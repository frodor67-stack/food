import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Edit2, X, Check } from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/context/AuthContext";
import { useQuery, useMutation } from "@tanstack/react-query";
import { format } from "date-fns";
import { ru } from "date-fns/locale";
import { getInitials } from "@/lib/utils";
import type { OrderWithLocation, PickupLocation } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const mealTypeNames: Record<string, string> = {
  breakfast: "Завтрак",
  lunch: "Обед", 
  dinner: "Ужин",
  night: "Ночной обед"
};

const statusNames: Record<string, string> = {
  confirmed: "Подтвержден",
  picked_up: "Выдан"
};

const statusColors: Record<string, string> = {
  confirmed: "bg-red-100 text-red-700",
  picked_up: "bg-green-100 text-green-700"
};

export const MyOrders = (): JSX.Element => {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const [editingOrderId, setEditingOrderId] = useState<number | null>(null);
  const [newPickupLocationId, setNewPickupLocationId] = useState<number | null>(null);
  
  const { data: orders = [], isLoading } = useQuery<OrderWithLocation[]>({
    queryKey: [`/api/orders/${user?.id}`],
    enabled: !!user?.id,
  });

  const { data: pickupLocations = [] } = useQuery<PickupLocation[]>({
    queryKey: ['/api/pickup-locations'],
  });

  const updateLocationMutation = useMutation({
    mutationFn: async ({ orderId, pickupLocationId }: { orderId: number; pickupLocationId: number }) => {
      return await apiRequest(`/api/orders/${orderId}/pickup-location`, 'PATCH', { pickupLocationId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/orders/${user?.id}`] });
      toast({
        title: "Успешно",
        description: "Место выдачи обновлено",
      });
      setEditingOrderId(null);
      setNewPickupLocationId(null);
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Ошибка",
        description: error.message || "Не удалось обновить место выдачи",
      });
    },
  });

  // Проверяем, можно ли изменить место выдачи для заказа
  const canEditPickupLocation = (orderDate: string): boolean => {
    const order = new Date(orderDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    order.setHours(0, 0, 0, 0);
    
    // Запрещаем изменение заказов за прошедшие дни
    if (order.getTime() < today.getTime()) {
      return false;
    }
    
    // Для заказа на сегодня проверяем, что текущее время до 8:00
    if (order.getTime() === today.getTime()) {
      const currentHour = new Date().getHours();
      const currentMinute = new Date().getMinutes();
      const currentTimeInMinutes = currentHour * 60 + currentMinute;
      const cutoffTimeInMinutes = 8 * 60; // 8:00 утра
      
      return currentTimeInMinutes < cutoffTimeInMinutes;
    }
    
    // Для будущих заказов всегда можно изменить
    return true;
  };

  const handleStartEdit = (order: OrderWithLocation) => {
    setEditingOrderId(order.id);
    setNewPickupLocationId(order.pickupLocationId);
  };

  const handleCancelEdit = () => {
    setEditingOrderId(null);
    setNewPickupLocationId(null);
  };

  const handleSaveEdit = (orderId: number) => {
    if (!newPickupLocationId) {
      toast({
        variant: "destructive",
        title: "Ошибка",
        description: "Выберите место выдачи",
      });
      return;
    }
    updateLocationMutation.mutate({ orderId, pickupLocationId: newPickupLocationId });
  };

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
              <Link href="/create-order" className="text-gray-600 font-medium [font-family:'Inter',sans-serif] hover:text-gray-900 pb-4">
                Создать заказ
              </Link>
              <Link href="/my-orders" className="text-red-600 font-medium [font-family:'Inter',sans-serif] border-b-2 border-red-600 pb-4">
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
            <Link href="/create-order" className="text-gray-600 text-sm font-medium [font-family:'Inter',sans-serif] hover:text-gray-900 pb-2 whitespace-nowrap">
              Создать заказ
            </Link>
            <Link href="/my-orders" className="text-red-600 text-sm font-medium [font-family:'Inter',sans-serif] border-b-2 border-red-600 pb-2 whitespace-nowrap">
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
            Мои заказы
          </h1>
          <p className="text-sm sm:text-base text-gray-600 [font-family:'Inter',sans-serif]">
            История ваших заказов
          </p>
        </div>

        {/* Orders List */}
        <Card className="border border-gray-200">
          <CardContent className="p-4 sm:p-6">
            <h3 className="text-base sm:text-lg font-semibold text-gray-900 [font-family:'Inter',sans-serif] mb-4 sm:mb-6">
              Заказы
            </h3>
            
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-red-600" />
              </div>
            ) : orders.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-sm sm:text-base text-gray-500 [font-family:'Inter',sans-serif]">
                  У вас пока нет заказов
                </p>
                <Link href="/create-order">
                  <Button className="mt-4">
                    Создать первый заказ
                  </Button>
                </Link>
              </div>
            ) : (
              <>
                {/* Desktop Table Header */}
                <div className="hidden md:grid grid-cols-6 gap-4 pb-4 border-b border-gray-200">
                  <div className="text-sm font-medium text-gray-600 [font-family:'Inter',sans-serif]">ID</div>
                  <div className="text-sm font-medium text-gray-600 [font-family:'Inter',sans-serif]">Тип</div>
                  <div className="text-sm font-medium text-gray-600 [font-family:'Inter',sans-serif]">Место</div>
                  <div className="text-sm font-medium text-gray-600 [font-family:'Inter',sans-serif]">Дата</div>
                  <div className="text-sm font-medium text-gray-600 [font-family:'Inter',sans-serif]">Статус</div>
                  <div className="text-sm font-medium text-gray-600 [font-family:'Inter',sans-serif]">Действия</div>
                </div>

                {/* Desktop Table Rows */}
                <div className="hidden md:block space-y-4 pt-4">
                  {orders.map((order) => (
                    <div key={order.id} className="grid grid-cols-6 gap-4 items-center py-3 hover:bg-gray-50 rounded-lg px-2">
                      <div className="text-sm font-medium text-gray-900 [font-family:'Inter',sans-serif]">
                        #{order.id}
                      </div>
                      <div className="text-sm text-gray-600 [font-family:'Inter',sans-serif]">
                        {mealTypeNames[order.mealType] || order.mealType}
                      </div>
                      <div className="text-sm text-gray-600 [font-family:'Inter',sans-serif]">
                        {editingOrderId === order.id ? (
                          <Select
                            value={newPickupLocationId?.toString()}
                            onValueChange={(value) => setNewPickupLocationId(parseInt(value))}
                          >
                            <SelectTrigger className="w-full" data-testid={`select-location-${order.id}`}>
                              <SelectValue placeholder="Выберите место" />
                            </SelectTrigger>
                            <SelectContent>
                              {pickupLocations.map((location) => (
                                <SelectItem key={location.id} value={location.id.toString()}>
                                  {location.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          order.location
                        )}
                      </div>
                      <div className="text-sm text-gray-600 [font-family:'Inter',sans-serif]">
                        {format(new Date(order.date), 'dd.MM.yyyy', { locale: ru })}
                      </div>
                      <div>
                        <Badge className={`${statusColors[order.status] || 'bg-gray-100 text-gray-700'} border-0 font-medium [font-family:'Inter',sans-serif]`}>
                          {statusNames[order.status] || order.status}
                        </Badge>
                      </div>
                      <div className="flex gap-2">
                        {editingOrderId === order.id ? (
                          <>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleSaveEdit(order.id)}
                              disabled={updateLocationMutation.isPending || !newPickupLocationId}
                              data-testid={`button-save-${order.id}`}
                            >
                              <Check className="h-4 w-4 text-green-600" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={handleCancelEdit}
                              disabled={updateLocationMutation.isPending}
                              data-testid={`button-cancel-${order.id}`}
                            >
                              <X className="h-4 w-4 text-red-600" />
                            </Button>
                          </>
                        ) : (
                          canEditPickupLocation(order.date) && order.status === 'confirmed' && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleStartEdit(order)}
                              data-testid={`button-edit-${order.id}`}
                            >
                              <Edit2 className="h-4 w-4 text-gray-600" />
                            </Button>
                          )
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Mobile Card View */}
                <div className="md:hidden space-y-3 pt-2">
                  {orders.map((order) => (
                    <div key={order.id} className="p-4 bg-gray-50 rounded-lg space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-gray-900 [font-family:'Inter',sans-serif]">
                          Заказ #{order.id}
                        </span>
                        <Badge className={`${statusColors[order.status] || 'bg-gray-100 text-gray-700'} border-0 font-medium text-xs [font-family:'Inter',sans-serif]`}>
                          {statusNames[order.status] || order.status}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div>
                          <span className="text-gray-600 [font-family:'Inter',sans-serif]">Тип:</span>
                          <span className="ml-1 text-gray-900 [font-family:'Inter',sans-serif]">
                            {mealTypeNames[order.mealType] || order.mealType}
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-600 [font-family:'Inter',sans-serif]">Дата:</span>
                          <span className="ml-1 text-gray-900 [font-family:'Inter',sans-serif]">
                            {format(new Date(order.date), 'dd.MM.yyyy', { locale: ru })}
                          </span>
                        </div>
                      </div>
                      <div className="text-sm">
                        <span className="text-gray-600 [font-family:'Inter',sans-serif]">Место:</span>
                        {editingOrderId === order.id ? (
                          <div className="mt-1 space-y-2">
                            <Select
                              value={newPickupLocationId?.toString()}
                              onValueChange={(value) => setNewPickupLocationId(parseInt(value))}
                            >
                              <SelectTrigger className="w-full" data-testid={`select-location-mobile-${order.id}`}>
                                <SelectValue placeholder="Выберите место" />
                              </SelectTrigger>
                              <SelectContent>
                                {pickupLocations.map((location) => (
                                  <SelectItem key={location.id} value={location.id.toString()}>
                                    {location.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                variant="default"
                                onClick={() => handleSaveEdit(order.id)}
                                disabled={updateLocationMutation.isPending || !newPickupLocationId}
                                className="flex-1"
                                data-testid={`button-save-mobile-${order.id}`}
                              >
                                <Check className="h-4 w-4 mr-1" />
                                Сохранить
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={handleCancelEdit}
                                disabled={updateLocationMutation.isPending}
                                className="flex-1"
                                data-testid={`button-cancel-mobile-${order.id}`}
                              >
                                <X className="h-4 w-4 mr-1" />
                                Отмена
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <span className="ml-1 text-gray-900 [font-family:'Inter',sans-serif]">
                            {order.location}
                          </span>
                        )}
                      </div>
                      {canEditPickupLocation(order.date) && order.status === 'confirmed' && editingOrderId !== order.id && (
                        <div className="flex gap-2 pt-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleStartEdit(order)}
                            className="w-full"
                            data-testid={`button-edit-mobile-${order.id}`}
                          >
                            <Edit2 className="h-4 w-4 mr-1" />
                            Изменить место выдачи
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
