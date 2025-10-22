import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Calendar, MapPin, Sun, Utensils, Moon, Star, CheckCircle2 } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/context/AuthContext";
import type { PickupLocation } from "@shared/schema";
import { format, addDays } from "date-fns";
import { ru } from "date-fns/locale";
import { cn, getInitials } from "@/lib/utils";

const mealTypes = [
  {
    id: "breakfast",
    name: "Завтрак",
    icon: Sun,
    color: "bg-yellow-100 text-yellow-600 border-yellow-200"
  },
  {
    id: "lunch", 
    name: "Обед",
    icon: Utensils,
    color: "bg-orange-100 text-orange-600 border-orange-200"
  },
  {
    id: "dinner",
    name: "Ужин", 
    icon: Moon,
    color: "bg-purple-100 text-purple-600 border-purple-200"
  },
  {
    id: "night",
    name: "Ночной обед",
    icon: Star,
    color: "bg-red-100 text-red-600 border-red-200"
  }
];

export const CreateOrder = (): JSX.Element => {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { user, logout } = useAuth();
  const [selectedMealTypes, setSelectedMealTypes] = React.useState<string[]>([]);
  const [selectedPickupLocationId, setSelectedPickupLocationId] = React.useState<string>("");
  const [selectedDates, setSelectedDates] = React.useState<string[]>([]);

  // Получаем места выдачи для организации пользователя
  const { data: pickupLocations = [] } = useQuery<PickupLocation[]>({
    queryKey: ['/api/pickup-locations', { organizationId: user?.organizationId }],
    queryFn: async () => {
      const response = await fetch(`/api/pickup-locations?organizationId=${user?.organizationId}`);
      if (!response.ok) throw new Error('Failed to fetch pickup locations');
      return response.json();
    },
    enabled: !!user?.organizationId,
  });

  // Проверяем, можно ли заказать на сегодня (до 8:00)
  const canOrderToday = React.useMemo(() => {
    const now = new Date();
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();
    const currentTimeInMinutes = currentHour * 60 + currentMinute;
    const cutoffTimeInMinutes = 8 * 60; // 8:00 утра
    return currentTimeInMinutes < cutoffTimeInMinutes;
  }, []);

  // Генерируем ближайшие 7 дней
  const next7Days = React.useMemo(() => {
    const days = [];
    const today = new Date();
    for (let i = 0; i < 7; i++) {
      const date = addDays(today, i);
      days.push({
        date: format(date, 'yyyy-MM-dd'),
        display: format(date, 'dd MMMM (EEEE)', { locale: ru }),
        short: format(date, 'dd.MM', { locale: ru }),
        isToday: i === 0,
        isDisabled: i === 0 && !canOrderToday
      });
    }
    return days;
  }, [canOrderToday]);

  const canSubmit = selectedMealTypes.length > 0 && selectedPickupLocationId && selectedDates.length > 0;

  const createOrderMutation = useMutation({
    mutationFn: async (orders: any[]) => {
      // Создаем все заказы последовательно
      const results = [];
      for (const order of orders) {
        const result = await apiRequest("/api/orders", "POST", order);
        results.push(result);
      }
      return results;
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['/api/orders'] });
      toast({
        title: "Заказы созданы",
        description: `Создано ${data.length} ${data.length === 1 ? 'заказ' : data.length < 5 ? 'заказа' : 'заказов'}`,
      });
      setLocation("/my-orders");
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка создания заказов",
        description: error.message || "Произошла ошибка при создании заказов",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = () => {
    if (canSubmit) {
      // Создаем массив заказов для каждой комбинации типа и даты
      const orders = [];
      for (const mealType of selectedMealTypes) {
        for (const date of selectedDates) {
          const mealName = mealTypes.find(m => m.id === mealType)?.name;
          orders.push({
            userId: user?.id,
            mealType: mealType,
            pickupLocationId: parseInt(selectedPickupLocationId),
            date: date,
            notes: `Заказ ${mealName} на ${format(new Date(date), 'dd.MM.yyyy', { locale: ru })}`
          });
        }
      }
      createOrderMutation.mutate(orders);
    }
  };

  const selectedLocationName = React.useMemo(() => {
    if (!selectedPickupLocationId) return "Не выбрано";
    const location = pickupLocations.find(loc => loc.id.toString() === selectedPickupLocationId);
    return location?.name || "Не выбрано";
  }, [selectedPickupLocationId, pickupLocations]);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14 sm:h-16">
            <div className="flex items-center space-x-2 sm:space-x-4">
              <div className="flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 bg-red-600 rounded-lg">
                <img
                  className="w-3.5 h-4 sm:w-4 sm:h-5"
                  alt="Logo"
                  src="/figmaAssets/frame.svg"
                />
              </div>
              <span className="text-base sm:text-lg font-semibold text-gray-900 [font-family:'Inter',sans-serif]">FoodOrder</span>
            </div>
            
            <nav className="hidden md:flex space-x-6 lg:space-x-8">
              <Link href="/create-order" className="text-red-600 font-medium [font-family:'Inter',sans-serif] border-b-2 border-red-600 pb-4">
                Создать заказ
              </Link>
              <Link href="/my-orders" className="text-gray-600 font-medium [font-family:'Inter',sans-serif] hover:text-gray-900 pb-4">
                Мои заказы
              </Link>
              <Link href="/pickup" className="text-gray-600 font-medium [font-family:'Inter',sans-serif] hover:text-gray-900 pb-4">
                Получение заказа
              </Link>
            </nav>

            <div className="flex items-center space-x-2 sm:space-x-3">
              <Link href="/user/profile" aria-label="Открыть профиль">
                <div className="w-7 h-7 sm:w-8 sm:h-8 bg-gray-300 rounded-full flex items-center justify-center text-xs font-medium text-gray-600 hover:bg-gray-400 cursor-pointer transition-colors">
                  {getInitials(user?.fullName)}
                </div>
              </Link>
              <Button variant="ghost" size="sm" onClick={logout} className="text-sm">
                Выйти
              </Button>
            </div>
          </div>
          
          {/* Mobile Navigation */}
          <nav className="md:hidden flex overflow-x-auto pb-3 pt-1 space-x-4 -mx-4 px-4">
            <Link href="/create-order" className="text-red-600 text-sm font-medium [font-family:'Inter',sans-serif] border-b-2 border-red-600 pb-2 whitespace-nowrap">
              Создать заказ
            </Link>
            <Link href="/my-orders" className="text-gray-600 text-sm font-medium [font-family:'Inter',sans-serif] hover:text-gray-900 pb-2 whitespace-nowrap">
              Мои заказы
            </Link>
            <Link href="/pickup" className="text-gray-600 text-sm font-medium [font-family:'Inter',sans-serif] hover:text-gray-900 pb-2 whitespace-nowrap">
              Получение заказа
            </Link>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-12">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 [font-family:'Inter',sans-serif] mb-2">
            Создать заказ
          </h1>
          <p className="text-sm sm:text-base text-gray-600 [font-family:'Inter',sans-serif]">
            Выберите параметры вашего заказа
          </p>
        </div>

        <div className="space-y-5 sm:space-y-6 lg:space-y-8">
          {/* Место получения заказа */}
          <Card className="border border-gray-200">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center space-x-2 mb-3 sm:mb-4">
                <MapPin className="w-4 h-4 sm:w-5 sm:h-5 text-red-600" />
                <Label className="text-base sm:text-lg font-semibold text-gray-900 [font-family:'Inter',sans-serif]">
                  Место получения заказа
                </Label>
              </div>
              <Select value={selectedPickupLocationId} onValueChange={setSelectedPickupLocationId}>
                <SelectTrigger className="w-full h-11 sm:h-12 text-sm sm:text-base [font-family:'Inter',sans-serif]">
                  <SelectValue placeholder="Выберите место получения" />
                </SelectTrigger>
                <SelectContent>
                  {pickupLocations && pickupLocations.length > 0 ? (
                    pickupLocations.filter(loc => loc.active).map((location) => (
                      <SelectItem key={location.id} value={location.id.toString()}>
                        {location.name}
                      </SelectItem>
                    ))
                  ) : (
                    <SelectItem value="no-locations" disabled>
                      Нет доступных мест получения
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {/* Вид заказа */}
          <Card className="border border-gray-200">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center space-x-2 mb-4 sm:mb-6">
                <Utensils className="w-4 h-4 sm:w-5 sm:h-5 text-red-600" />
                <Label className="text-base sm:text-lg font-semibold text-gray-900 [font-family:'Inter',sans-serif]">
                  Виды заказов (можно выбрать несколько)
                </Label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                {mealTypes.map((meal) => {
                  const IconComponent = meal.icon;
                  const isSelected = selectedMealTypes.includes(meal.id);
                  const toggleMealType = () => {
                    if (isSelected) {
                      setSelectedMealTypes(selectedMealTypes.filter(id => id !== meal.id));
                    } else {
                      setSelectedMealTypes([...selectedMealTypes, meal.id]);
                    }
                  };
                  return (
                    <div
                      key={meal.id}
                      onClick={toggleMealType}
                      className={`p-4 rounded-xl border-2 transition-all duration-200 cursor-pointer ${
                        isSelected
                          ? 'border-red-500 bg-red-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <Checkbox 
                          checked={isSelected}
                          onCheckedChange={toggleMealType}
                          className="h-5 w-5"
                          data-testid={`checkbox-meal-${meal.id}`}
                        />
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${meal.color}`}>
                          <IconComponent className="w-5 h-5" />
                        </div>
                        <div className="flex-1">
                          <h3 className="text-sm sm:text-base font-semibold text-gray-900 [font-family:'Inter',sans-serif]">
                            {meal.name}
                          </h3>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Даты заказа */}
          <Card className="border border-gray-200">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center space-x-2 mb-4 sm:mb-6">
                <Calendar className="w-4 h-4 sm:w-5 sm:h-5 text-red-600" />
                <Label className="text-base sm:text-lg font-semibold text-gray-900 [font-family:'Inter',sans-serif]">
                  Выберите дни (можно выбрать несколько)
                </Label>
              </div>
              {!canOrderToday && (
                <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <p className="text-sm text-yellow-800">
                    ⏰ Заказ на сегодня недоступен. Заказы на текущий день принимаются только до 8:00 утра.
                  </p>
                </div>
              )}
              <div className="space-y-2 sm:space-y-3">
                {next7Days.map((day) => {
                  const isSelected = selectedDates.includes(day.date);
                  const toggleDate = () => {
                    if (day.isDisabled) return;
                    if (isSelected) {
                      setSelectedDates(selectedDates.filter(d => d !== day.date));
                    } else {
                      setSelectedDates([...selectedDates, day.date]);
                    }
                  };
                  return (
                    <div
                      key={day.date}
                      onClick={toggleDate}
                      className={`p-3 sm:p-4 rounded-lg border-2 transition-all duration-200 ${
                        day.isDisabled
                          ? 'opacity-50 cursor-not-allowed bg-gray-100 border-gray-200'
                          : isSelected
                          ? 'border-red-500 bg-red-50 cursor-pointer'
                          : 'border-gray-200 hover:border-gray-300 cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <Checkbox 
                          checked={isSelected}
                          onCheckedChange={toggleDate}
                          className="h-5 w-5"
                          disabled={day.isDisabled}
                          data-testid={`checkbox-date-${day.date}`}
                        />
                        <div className="flex-1">
                          <p className={`text-sm sm:text-base font-medium [font-family:'Inter',sans-serif] ${
                            day.isDisabled ? 'text-gray-400' : 'text-gray-900'
                          }`}>
                            {day.display}
                            {day.isToday && !day.isDisabled && (
                              <span className="ml-2 text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">Сегодня</span>
                            )}
                            {day.isDisabled && (
                              <span className="ml-2 text-xs text-gray-500">(недоступно)</span>
                            )}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Сводка заказа */}
          <Card className="border border-gray-200 bg-gray-50">
            <CardContent className="p-4 sm:p-6">
              <h3 className="text-base sm:text-lg font-semibold text-gray-900 [font-family:'Inter',sans-serif] mb-3 sm:mb-4">
                Сводка заказов
              </h3>
              <div className="space-y-3 sm:space-y-4 text-sm [font-family:'Inter',sans-serif]">
                <div>
                  <span className="text-gray-600 font-medium">Место получения:</span>
                  <p className="text-gray-900 mt-1">
                    {selectedLocationName}
                  </p>
                </div>
                <div>
                  <span className="text-gray-600 font-medium">Виды заказов ({selectedMealTypes.length}):</span>
                  <div className="mt-1 space-y-1">
                    {selectedMealTypes.length > 0 ? (
                      selectedMealTypes.map(id => (
                        <div key={id} className="text-gray-900">
                          • {mealTypes.find(m => m.id === id)?.name}
                        </div>
                      ))
                    ) : (
                      <p className="text-gray-900">Не выбрано</p>
                    )}
                  </div>
                </div>
                <div>
                  <span className="text-gray-600 font-medium">Дни ({selectedDates.length}):</span>
                  <div className="mt-1 space-y-1">
                    {selectedDates.length > 0 ? (
                      selectedDates.map(date => (
                        <div key={date} className="text-gray-900">
                          • {format(new Date(date), 'dd.MM.yyyy (EEEE)', { locale: ru })}
                        </div>
                      ))
                    ) : (
                      <p className="text-gray-900">Не выбрано</p>
                    )}
                  </div>
                </div>
                <div className="pt-2 border-t border-gray-300">
                  <span className="text-gray-600 font-medium">Всего будет создано заказов:</span>
                  <p className="text-xl font-bold text-red-600 mt-1">
                    {selectedMealTypes.length * selectedDates.length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 pt-2 sm:pt-4">
            <Button 
              variant="outline" 
              className="w-full sm:flex-1 h-11 sm:h-12 text-sm sm:text-base [font-family:'Inter',sans-serif]"
              onClick={() => setLocation("/dashboard")}
            >
              Отмена
            </Button>
            <Button 
              className="w-full sm:flex-1 h-11 sm:h-12 text-sm sm:text-base [font-family:'Inter',sans-serif] bg-red-600 hover:bg-red-700"
              disabled={!canSubmit || createOrderMutation.isPending}
              onClick={handleSubmit}
              data-testid="button-submit-order"
            >
              {createOrderMutation.isPending ? "Создание..." : "✓ Подтвердить заказ"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
