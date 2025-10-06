import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar, MapPin, Sun, Utensils, Moon, Star, CalendarIcon } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/context/AuthContext";
import type { Organization } from "@shared/schema";
import { format } from "date-fns";
import { ru } from "date-fns/locale";
import { cn } from "@/lib/utils";

const mealTypes = [
  {
    id: "breakfast",
    name: "Завтрак",
    time: "7:00 - 11:00",
    icon: Sun,
    color: "bg-yellow-100 text-yellow-600 border-yellow-200"
  },
  {
    id: "lunch", 
    name: "Обед",
    time: "12:00 - 16:00",
    icon: Utensils,
    color: "bg-orange-100 text-orange-600 border-orange-200"
  },
  {
    id: "dinner",
    name: "Ужин", 
    time: "18:00 - 22:00",
    icon: Moon,
    color: "bg-purple-100 text-purple-600 border-purple-200"
  },
  {
    id: "night",
    name: "Ночной обед",
    time: "23:00 - 6:00",
    icon: Star,
    color: "bg-blue-100 text-blue-600 border-blue-200"
  }
];

export const CreateOrder = (): JSX.Element => {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { user, logout } = useAuth();
  const [selectedMealType, setSelectedMealType] = React.useState<string>("");
  const [selectedLocation, setSelectedLocation] = React.useState<string>("");
  const [selectedDate, setSelectedDate] = React.useState<Date | undefined>(new Date());

  // Получаем данные организации пользователя
  const { data: organization } = useQuery<Organization>({
    queryKey: [`/api/organizations/${user?.organizationId}`],
    enabled: !!user?.organizationId,
  });

  const canSubmit = selectedMealType && selectedLocation && selectedDate;

  const createOrderMutation = useMutation({
    mutationFn: async (orderData: any) => {
      return apiRequest("/api/orders", "POST", orderData);
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['/api/orders'] });
      toast({
        title: "Заказ создан",
        description: `Заказ #${data.orderId} успешно создан`,
      });
      setLocation("/my-orders");
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка создания заказа",
        description: error.message || "Произошла ошибка при создании заказа",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = () => {
    if (canSubmit && selectedDate) {
      const formattedDate = format(selectedDate, 'yyyy-MM-dd');
      createOrderMutation.mutate({
        userId: user?.id,
        mealType: selectedMealType,
        location: selectedLocation,
        date: formattedDate,
        notes: `Заказ ${mealTypes.find(m => m.id === selectedMealType)?.name} на ${format(selectedDate, 'dd.MM.yyyy', { locale: ru })}`
      });
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14 sm:h-16">
            <div className="flex items-center space-x-2 sm:space-x-4">
              <div className="flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 bg-blue-600 rounded-lg">
                <img
                  className="w-3.5 h-4 sm:w-4 sm:h-5"
                  alt="Logo"
                  src="/figmaAssets/frame.svg"
                />
              </div>
              <span className="text-base sm:text-lg font-semibold text-gray-900 [font-family:'Inter',sans-serif]">FoodOrder</span>
            </div>
            
            <nav className="hidden md:flex space-x-6 lg:space-x-8">
              <Link href="/create-order" className="text-blue-600 font-medium [font-family:'Inter',sans-serif] border-b-2 border-blue-600 pb-4">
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
              <div className="w-7 h-7 sm:w-8 sm:h-8 bg-gray-300 rounded-full flex items-center justify-center text-xs font-medium text-gray-600">
                {user?.username?.slice(0, 2).toUpperCase()}
              </div>
              <Button variant="ghost" size="sm" onClick={logout} className="text-sm">
                Выйти
              </Button>
            </div>
          </div>
          
          {/* Mobile Navigation */}
          <nav className="md:hidden flex overflow-x-auto pb-3 pt-1 space-x-4 -mx-4 px-4">
            <Link href="/create-order" className="text-blue-600 text-sm font-medium [font-family:'Inter',sans-serif] border-b-2 border-blue-600 pb-2 whitespace-nowrap">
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
                <MapPin className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600" />
                <Label className="text-base sm:text-lg font-semibold text-gray-900 [font-family:'Inter',sans-serif]">
                  Место получения заказа
                </Label>
              </div>
              <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                <SelectTrigger className="w-full h-11 sm:h-12 text-sm sm:text-base [font-family:'Inter',sans-serif]">
                  <SelectValue placeholder="Выберите место получения" />
                </SelectTrigger>
                <SelectContent>
                  {organization?.locations && organization.locations.length > 0 ? (
                    organization.locations.map((location, index) => (
                      <SelectItem key={index} value={location}>
                        {location}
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
                <Utensils className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600" />
                <Label className="text-base sm:text-lg font-semibold text-gray-900 [font-family:'Inter',sans-serif]">
                  Вид заказа
                </Label>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
                {mealTypes.map((meal) => {
                  const IconComponent = meal.icon;
                  return (
                    <button
                      key={meal.id}
                      onClick={() => setSelectedMealType(meal.id)}
                      className={`p-3 sm:p-4 rounded-xl border-2 transition-all duration-200 ${
                        selectedMealType === meal.id
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="text-center space-y-2 sm:space-y-3">
                        <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl mx-auto flex items-center justify-center ${meal.color}`}>
                          <IconComponent className="w-5 h-5 sm:w-6 sm:h-6" />
                        </div>
                        <div>
                          <h3 className="text-sm sm:text-base font-semibold text-gray-900 [font-family:'Inter',sans-serif]">
                            {meal.name}
                          </h3>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Дата заказа */}
          <Card className="border border-gray-200">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center space-x-2 mb-3 sm:mb-4">
                <Calendar className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600" />
                <Label className="text-base sm:text-lg font-semibold text-gray-900 [font-family:'Inter',sans-serif]">
                  Дата заказа
                </Label>
              </div>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full h-11 sm:h-12 justify-start text-left font-normal text-sm sm:text-base [font-family:'Inter',sans-serif]",
                      !selectedDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {selectedDate ? (
                      format(selectedDate, 'dd MMMM yyyy', { locale: ru })
                    ) : (
                      <span>Выберите дату</span>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <CalendarComponent
                    mode="single"
                    selected={selectedDate}
                    onSelect={setSelectedDate}
                    defaultMonth={selectedDate}
                    locale={ru}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </CardContent>
          </Card>

          {/* Сводка заказа */}
          <Card className="border border-gray-200 bg-gray-50">
            <CardContent className="p-4 sm:p-6">
              <h3 className="text-base sm:text-lg font-semibold text-gray-900 [font-family:'Inter',sans-serif] mb-3 sm:mb-4">
                Сводка заказа
              </h3>
              <div className="space-y-2 sm:space-y-3 text-sm [font-family:'Inter',sans-serif]">
                <div className="flex justify-between">
                  <span className="text-gray-600">Место получения:</span>
                  <span className="text-gray-900 text-right">
                    {selectedLocation || "Не выбрано"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Вид заказа:</span>
                  <span className="text-gray-900 text-right">
                    {selectedMealType ? mealTypes.find(m => m.id === selectedMealType)?.name : "Не выбрано"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Дата:</span>
                  <span className="text-gray-900 text-right">
                    {selectedDate ? format(selectedDate, 'dd.MM.yyyy', { locale: ru }) : "Не выбрано"}
                  </span>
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
              className="w-full sm:flex-1 h-11 sm:h-12 text-sm sm:text-base [font-family:'Inter',sans-serif] bg-blue-600 hover:bg-blue-700"
              disabled={!canSubmit || createOrderMutation.isPending}
              onClick={handleSubmit}
            >
              {createOrderMutation.isPending ? "Создание..." : "✓ Подтвердить заказ"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};