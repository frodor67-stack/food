import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Calendar, MapPin, Sun, Utensils, Moon, Star, CheckCircle2 } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/context/AuthContext";
import type { PickupLocation } from "@shared/schema";
import { format, addDays } from "date-fns";
import { ru, enUS, tr as trLocale } from "date-fns/locale";
import { cn, getInitials } from "@/lib/utils";
import { useLanguage } from '@/context/LanguageContext';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';

const mealTypesConfig = [
  {
    id: "breakfast",
    icon: Sun,
    color: "bg-yellow-100 text-yellow-600 border-yellow-200"
  },
  {
    id: "lunch", 
    icon: Utensils,
    color: "bg-orange-100 text-orange-600 border-orange-200"
  },
  {
    id: "dinner",
    icon: Moon,
    color: "bg-purple-100 text-purple-600 border-purple-200"
  },
  {
    id: "night",
    icon: Star,
    color: "bg-red-100 text-red-600 border-red-200"
  }
];

export const CreateOrder = (): JSX.Element => {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { user, logout } = useAuth();
  const { t, language } = useLanguage();
  const [selectedMealTypes, setSelectedMealTypes] = React.useState<string[]>([]);
  const [selectedMenu, setSelectedMenu] = React.useState<string>(user?.preferredMenu || "russian");
  const [selectedPickupLocationId, setSelectedPickupLocationId] = React.useState<string>("");
  const [selectedDates, setSelectedDates] = React.useState<string[]>([]);

  // Получаем локаль date-fns на основе выбранного языка
  const getDateLocale = () => {
    switch (language) {
      case 'en':
        return enUS;
      case 'tr':
        return trLocale;
      default:
        return ru;
    }
  };

  // Получаем все места выдачи
  const { data: pickupLocations = [] } = useQuery<PickupLocation[]>({
    queryKey: ['/api/pickup-locations'],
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
    const dateLocale = getDateLocale();
    for (let i = 0; i < 7; i++) {
      const date = addDays(today, i);
      days.push({
        date: format(date, 'yyyy-MM-dd'),
        display: format(date, 'dd MMMM (EEEE)', { locale: dateLocale }),
        short: format(date, 'dd.MM', { locale: dateLocale }),
        isToday: i === 0,
        isDisabled: i === 0 && !canOrderToday
      });
    }
    return days;
  }, [canOrderToday, language]);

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
        title: t('order.ordersCreated'),
        description: `${t('order.ordersCreatedCount')}: ${data.length}`,
      });
      setLocation("/my-orders");
    },
    onError: (error: any) => {
      toast({
        title: t('order.orderCreationFailed'),
        description: error.message || t('order.orderCreationError'),
        variant: "destructive",
      });
    },
  });

  const handleSubmit = async () => {
    if (canSubmit) {
      // Сначала сохраняем предпочтение меню
      try {
        await apiRequest("/api/user/preferred-menu", "POST", { preferredMenu: selectedMenu });
      } catch (error) {
        console.error("Failed to save menu preference:", error);
      }
      
      // Создаем массив заказов: по одному заказу на каждую комбинацию (mealType × date)
      const orders = [];
      const dateLocale = getDateLocale();
      for (const mealType of selectedMealTypes) {
        for (const date of selectedDates) {
          const mealName = t(`order.${mealType}` as any);
          orders.push({
            userId: user?.id,
            mealType: mealType,
            menuLanguage: selectedMenu,
            pickupLocationId: parseInt(selectedPickupLocationId),
            date: date,
            notes: `${mealName} - ${format(new Date(date), 'dd.MM.yyyy', { locale: dateLocale })}`
          });
        }
      }
      createOrderMutation.mutate(orders);
    }
  };

  const selectedLocationName = React.useMemo(() => {
    if (!selectedPickupLocationId) return t('order.notSelected');
    const location = pickupLocations.find(loc => loc.id.toString() === selectedPickupLocationId);
    return location?.name || t('order.notSelected');
  }, [selectedPickupLocationId, pickupLocations, t]);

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
                {t('order.create')}
              </Link>
              <Link href="/my-orders" className="text-gray-600 font-medium [font-family:'Inter',sans-serif] hover:text-gray-900 pb-4">
                {t('myOrders.title')}
              </Link>
              <Link href="/pickup" className="text-gray-600 font-medium [font-family:'Inter',sans-serif] hover:text-gray-900 pb-4">
                {t('order.pickup')}
              </Link>
            </nav>

            <div className="flex items-center space-x-2 sm:space-x-3">
              <LanguageSwitcher />
              <Link href="/user/profile" aria-label={t('aria.openProfile')}>
                <div className="w-7 h-7 sm:w-8 sm:h-8 bg-gray-300 rounded-full flex items-center justify-center text-xs font-medium text-gray-600 hover:bg-gray-400 cursor-pointer transition-colors">
                  {getInitials(user?.fullName)}
                </div>
              </Link>
              <Button variant="ghost" size="sm" onClick={logout} className="text-sm">
                {t('common.logout')}
              </Button>
            </div>
          </div>
          
          {/* Mobile Navigation */}
          <nav className="md:hidden flex overflow-x-auto pb-3 pt-1 space-x-4 -mx-4 px-4">
            <Link href="/create-order" className="text-red-600 text-sm font-medium [font-family:'Inter',sans-serif] border-b-2 border-red-600 pb-2 whitespace-nowrap">
              {t('order.create')}
            </Link>
            <Link href="/my-orders" className="text-gray-600 text-sm font-medium [font-family:'Inter',sans-serif] hover:text-gray-900 pb-2 whitespace-nowrap">
              {t('myOrders.title')}
            </Link>
            <Link href="/pickup" className="text-gray-600 text-sm font-medium [font-family:'Inter',sans-serif] hover:text-gray-900 pb-2 whitespace-nowrap">
              {t('order.pickup')}
            </Link>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-12">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 [font-family:'Inter',sans-serif] mb-2">
            {t('order.create')}
          </h1>
          <p className="text-sm sm:text-base text-gray-600 [font-family:'Inter',sans-serif]">
            {t('order.selectParameters')}
          </p>
        </div>

        <div className="space-y-5 sm:space-y-6 lg:space-y-8">
          {/* Место получения заказа */}
          <Card className="border border-gray-200">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center space-x-2 mb-3 sm:mb-4">
                <MapPin className="w-4 h-4 sm:w-5 sm:h-5 text-red-600" />
                <Label className="text-base sm:text-lg font-semibold text-gray-900 [font-family:'Inter',sans-serif]">
                  {t('order.pickupLocationLabel')}
                </Label>
              </div>
              <Select value={selectedPickupLocationId} onValueChange={setSelectedPickupLocationId}>
                <SelectTrigger className="w-full h-11 sm:h-12 text-sm sm:text-base [font-family:'Inter',sans-serif]">
                  <SelectValue placeholder={t('order.selectPickupLocationPlaceholder')} />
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
                      {t('order.noLocationsAvailable')}
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {/* Выбор меню */}
          <Card className="border border-gray-200">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center space-x-2 mb-4 sm:mb-6">
                <Utensils className="w-4 h-4 sm:w-5 sm:h-5 text-red-600" />
                <Label className="text-base sm:text-lg font-semibold text-gray-900 [font-family:'Inter',sans-serif]">
                  {t('order.menuSelection')}
                </Label>
              </div>
              <RadioGroup value={selectedMenu} onValueChange={setSelectedMenu} className="space-y-3">
                <div 
                  className={`p-4 rounded-xl border-2 transition-all duration-200 cursor-pointer ${
                    selectedMenu === 'russian' ? 'border-red-500 bg-red-50' : 'border-gray-200 hover:border-gray-300'
                  }`}
                  onClick={() => setSelectedMenu('russian')}
                >
                  <div className="flex items-center space-x-3">
                    <RadioGroupItem value="russian" id="menu-russian" />
                    <Label htmlFor="menu-russian" className="flex-1 cursor-pointer text-sm sm:text-base font-semibold text-gray-900 [font-family:'Inter',sans-serif]">
                      {t('order.russianMenu')}
                    </Label>
                  </div>
                </div>
                <div 
                  className={`p-4 rounded-xl border-2 transition-all duration-200 cursor-pointer ${
                    selectedMenu === 'turkish' ? 'border-red-500 bg-red-50' : 'border-gray-200 hover:border-gray-300'
                  }`}
                  onClick={() => setSelectedMenu('turkish')}
                >
                  <div className="flex items-center space-x-3">
                    <RadioGroupItem value="turkish" id="menu-turkish" />
                    <Label htmlFor="menu-turkish" className="flex-1 cursor-pointer text-sm sm:text-base font-semibold text-gray-900 [font-family:'Inter',sans-serif]">
                      {t('order.turkishMenu')}
                    </Label>
                  </div>
                </div>
              </RadioGroup>
            </CardContent>
          </Card>

          {/* Вид заказа */}
          <Card className="border border-gray-200">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center space-x-2 mb-4 sm:mb-6">
                <Utensils className="w-4 h-4 sm:w-5 sm:h-5 text-red-600" />
                <Label className="text-base sm:text-lg font-semibold text-gray-900 [font-family:'Inter',sans-serif]">
                  {t('order.mealType')}
                </Label>
              </div>
              <div className="space-y-3">
                {mealTypesConfig.map((meal) => {
                  const IconComponent = meal.icon;
                  const isSelected = selectedMealTypes.includes(meal.id);
                  return (
                    <div
                      key={meal.id}
                      onClick={() => {
                        setSelectedMealTypes(prev => 
                          prev.includes(meal.id) 
                            ? prev.filter(m => m !== meal.id) 
                            : [...prev, meal.id]
                        );
                      }}
                      className={`p-4 rounded-xl border-2 transition-all duration-200 cursor-pointer ${
                        isSelected ? 'border-red-500 bg-red-50' : 'border-gray-200 hover:border-gray-300'
                      }`}
                      data-testid={`meal-option-${meal.id}`}
                    >
                      <div className="flex items-center space-x-3">
                        <Checkbox 
                          id={`meal-${meal.id}`} 
                          checked={isSelected}
                          onCheckedChange={(checked) => {
                            setSelectedMealTypes(prev => 
                              checked 
                                ? [...prev, meal.id] 
                                : prev.filter(m => m !== meal.id)
                            );
                          }}
                        />
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${meal.color}`}>
                          <IconComponent className="w-5 h-5" />
                        </div>
                        <Label htmlFor={`meal-${meal.id}`} className="flex-1 cursor-pointer text-sm sm:text-base font-semibold text-gray-900 [font-family:'Inter',sans-serif]">
                          {t(`order.${meal.id}` as any)}
                        </Label>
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
                  {t('order.selectDatesMultiple')}
                </Label>
              </div>
              {!canOrderToday && (
                <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <p className="text-sm text-yellow-800">
                    {t('order.todayUnavailable')}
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
                              <span className="ml-2 text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">{t('order.today')}</span>
                            )}
                            {day.isDisabled && (
                              <span className="ml-2 text-xs text-gray-500">{t('order.unavailable')}</span>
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
                {t('order.orderSummary')}
              </h3>
              <div className="space-y-3 sm:space-y-4 text-sm [font-family:'Inter',sans-serif]">
                <div>
                  <span className="text-gray-600 font-medium">{t('order.menuSelection')}:</span>
                  <p className="text-gray-900 mt-1">
                    {selectedMenu === 'russian' ? t('order.russianMenu') : t('order.turkishMenu')}
                  </p>
                </div>
                <div>
                  <span className="text-gray-600 font-medium">{t('order.mealType')}:</span>
                  <div className="mt-1">
                    {selectedMealTypes.length > 0 ? (
                      selectedMealTypes.map(mealType => (
                        <div key={mealType} className="text-gray-900">
                          • {t(`order.${mealType}` as any)}
                        </div>
                      ))
                    ) : (
                      <p className="text-gray-900">{t('order.notSelected')}</p>
                    )}
                  </div>
                </div>
                <div>
                  <span className="text-gray-600 font-medium">{t('order.pickupLocationColon')}</span>
                  <p className="text-gray-900 mt-1">
                    {selectedLocationName}
                  </p>
                </div>
                <div>
                  <span className="text-gray-600 font-medium">{t('order.daysCount')} ({selectedDates.length}):</span>
                  <div className="mt-1 space-y-1">
                    {selectedDates.length > 0 ? (
                      selectedDates.map(date => (
                        <div key={date} className="text-gray-900">
                          • {format(new Date(date), 'dd.MM.yyyy (EEEE)', { locale: getDateLocale() })}
                        </div>
                      ))
                    ) : (
                      <p className="text-gray-900">{t('order.notSelected')}</p>
                    )}
                  </div>
                </div>
                <div className="pt-2 border-t border-gray-300">
                  <span className="text-gray-600 font-medium">{t('order.totalOrdersWillBeCreated')}</span>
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
              {t('common.cancel')}
            </Button>
            <Button 
              className="w-full sm:flex-1 h-11 sm:h-12 text-sm sm:text-base [font-family:'Inter',sans-serif] bg-red-600 hover:bg-red-700"
              disabled={!canSubmit || createOrderMutation.isPending}
              onClick={handleSubmit}
              data-testid="button-submit-order"
            >
              {createOrderMutation.isPending ? t('order.creating') : t('order.confirm')}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
