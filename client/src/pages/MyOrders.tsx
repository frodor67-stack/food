import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Edit2, X, Check, Trash2 } from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/context/AuthContext";
import { useQuery, useMutation } from "@tanstack/react-query";
import { format } from "date-fns";
import { ru, enUS, tr as trLocale } from "date-fns/locale";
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useLanguage } from '@/context/LanguageContext';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';

const statusColors: Record<string, string> = {
  confirmed: "bg-red-100 text-red-700",
  picked_up: "bg-green-100 text-green-700"
};

export const MyOrders = (): JSX.Element => {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const { t, language } = useLanguage();
  const [editingOrderId, setEditingOrderId] = useState<number | null>(null);
  const [newPickupLocationId, setNewPickupLocationId] = useState<number | null>(null);
  const [deletingOrderId, setDeletingOrderId] = useState<number | null>(null);
  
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
        title: t('common.success'),
        description: t('myOrders.locationUpdated'),
      });
      setEditingOrderId(null);
      setNewPickupLocationId(null);
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: t('common.error'),
        description: error.message || t('myOrders.updateFailed'),
      });
    },
  });

  const deleteOrderMutation = useMutation({
    mutationFn: async (orderId: number) => {
      return await apiRequest(`/api/orders/${orderId}`, 'DELETE');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/orders/${user?.id}`] });
      toast({
        title: t('common.success'),
        description: t('myOrders.orderDeleted'),
      });
      setDeletingOrderId(null);
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: t('common.error'),
        description: error.message || t('myOrders.deleteFailed'),
      });
      setDeletingOrderId(null);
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

  // Проверяем, можно ли удалить заказ
  const canDeleteOrder = (orderDate: string): boolean => {
    const order = new Date(orderDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    order.setHours(0, 0, 0, 0);
    
    // Запрещаем удаление заказов за прошедшие дни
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
    
    // Для будущих заказов удаление разрешено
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
        title: t('common.error'),
        description: t('myOrders.selectLocationError'),
      });
      return;
    }
    updateLocationMutation.mutate({ orderId, pickupLocationId: newPickupLocationId });
  };

  const handleDeleteClick = (order: OrderWithLocation) => {
    if (!canDeleteOrder(order.date)) {
      toast({
        variant: "destructive",
        title: t('common.error'),
        description: t('myOrders.cannotDeleteAfter8am'),
      });
      return;
    }
    setDeletingOrderId(order.id);
  };

  const handleConfirmDelete = () => {
    if (deletingOrderId) {
      deleteOrderMutation.mutate(deletingOrderId);
    }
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
                {t('order.create')}
              </Link>
              <Link href="/my-orders" className="text-red-600 font-medium [font-family:'Inter',sans-serif] border-b-2 border-red-600 pb-4">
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
            <Link href="/create-order" className="text-gray-600 text-sm font-medium [font-family:'Inter',sans-serif] hover:text-gray-900 pb-2 whitespace-nowrap">
              {t('order.create')}
            </Link>
            <Link href="/my-orders" className="text-red-600 text-sm font-medium [font-family:'Inter',sans-serif] border-b-2 border-red-600 pb-2 whitespace-nowrap">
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
            {t('myOrders.title')}
          </h1>
          <p className="text-sm sm:text-base text-gray-600 [font-family:'Inter',sans-serif]">
            {t('myOrders.orderHistory')}
          </p>
        </div>

        {/* Orders List */}
        <Card className="border border-gray-200">
          <CardContent className="p-4 sm:p-6">
            <h3 className="text-base sm:text-lg font-semibold text-gray-900 [font-family:'Inter',sans-serif] mb-4 sm:mb-6">
              {t('myOrders.orders')}
            </h3>
            
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-red-600" />
              </div>
            ) : orders.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-sm sm:text-base text-gray-500 [font-family:'Inter',sans-serif]">
                  {t('myOrders.noOrders')}
                </p>
                <Link href="/create-order">
                  <Button className="mt-4">
                    {t('myOrders.createFirstOrder')}
                  </Button>
                </Link>
              </div>
            ) : (
              <>
                {/* Desktop Table Header */}
                <div className="hidden md:grid grid-cols-6 gap-4 pb-4 border-b border-gray-200">
                  <div className="text-sm font-medium text-gray-600 [font-family:'Inter',sans-serif]">{t('myOrders.id')}</div>
                  <div className="text-sm font-medium text-gray-600 [font-family:'Inter',sans-serif]">{t('myOrders.type')}</div>
                  <div className="text-sm font-medium text-gray-600 [font-family:'Inter',sans-serif]">{t('myOrders.location')}</div>
                  <div className="text-sm font-medium text-gray-600 [font-family:'Inter',sans-serif]">{t('myOrders.date')}</div>
                  <div className="text-sm font-medium text-gray-600 [font-family:'Inter',sans-serif]">{t('common.status')}</div>
                  <div className="text-sm font-medium text-gray-600 [font-family:'Inter',sans-serif]">{t('myOrders.actions')}</div>
                </div>

                {/* Desktop Table Rows */}
                <div className="hidden md:block space-y-4 pt-4">
                  {orders.map((order) => (
                    <div key={order.id} className="grid grid-cols-6 gap-4 items-center py-3 hover:bg-gray-50 rounded-lg px-2">
                      <div className="text-sm font-medium text-gray-900 [font-family:'Inter',sans-serif]">
                        #{order.id}
                      </div>
                      <div className="text-sm text-gray-600 [font-family:'Inter',sans-serif] flex items-center gap-2">
                        <span>{t(`order.${order.mealType}` as any)}</span>
                        {order.menuLanguage && (
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span 
                                  className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200"
                                  data-testid={`badge-menu-${order.id}`}
                                >
                                  {order.menuLanguage === 'russian' ? 'RU' : 'TR'}
                                </span>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>{t(order.menuLanguage === 'russian' ? 'order.russianMenu' : 'order.turkishMenu')}</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        )}
                      </div>
                      <div className="text-sm text-gray-600 [font-family:'Inter',sans-serif]">
                        {editingOrderId === order.id ? (
                          <Select
                            value={newPickupLocationId?.toString()}
                            onValueChange={(value) => setNewPickupLocationId(parseInt(value))}
                          >
                            <SelectTrigger className="w-full" data-testid={`select-location-${order.id}`}>
                              <SelectValue placeholder={t('myOrders.selectLocation')} />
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
                        {format(new Date(order.date), 'dd.MM.yyyy', { locale: getDateLocale() })}
                      </div>
                      <div>
                        <Badge className={`${statusColors[order.status] || 'bg-gray-100 text-gray-700'} border-0 font-medium [font-family:'Inter',sans-serif]`}>
                          {t(`myOrders.status.${order.status}` as any)}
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
                          <>
                            {canEditPickupLocation(order.date) && order.status === 'confirmed' && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleStartEdit(order)}
                                data-testid={`button-edit-${order.id}`}
                              >
                                <Edit2 className="h-4 w-4 text-gray-600" />
                              </Button>
                            )}
                            {canDeleteOrder(order.date) && order.status === 'confirmed' && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleDeleteClick(order)}
                                data-testid={`button-delete-${order.id}`}
                              >
                                <Trash2 className="h-4 w-4 text-red-600" />
                              </Button>
                            )}
                          </>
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
                          {t('myOrders.orderId')} #{order.id}
                        </span>
                        <Badge className={`${statusColors[order.status] || 'bg-gray-100 text-gray-700'} border-0 font-medium text-xs [font-family:'Inter',sans-serif]`}>
                          {t(`myOrders.status.${order.status}` as any)}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div>
                          <span className="text-gray-600 [font-family:'Inter',sans-serif]">{t('myOrders.type')}</span>
                          <div className="flex items-center gap-1 mt-1">
                            <span className="text-gray-900 [font-family:'Inter',sans-serif]">
                              {t(`order.${order.mealType}` as any)}
                            </span>
                            {order.menuLanguage && (
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <span 
                                      className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200"
                                      data-testid={`badge-menu-mobile-${order.id}`}
                                    >
                                      {order.menuLanguage === 'russian' ? 'RU' : 'TR'}
                                    </span>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p>{t(order.menuLanguage === 'russian' ? 'order.russianMenu' : 'order.turkishMenu')}</p>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            )}
                          </div>
                        </div>
                        <div>
                          <span className="text-gray-600 [font-family:'Inter',sans-serif]">{t('myOrders.date')}</span>
                          <span className="ml-1 text-gray-900 [font-family:'Inter',sans-serif]">
                            {format(new Date(order.date), 'dd.MM.yyyy', { locale: getDateLocale() })}
                          </span>
                        </div>
                      </div>
                      <div className="text-sm">
                        <span className="text-gray-600 [font-family:'Inter',sans-serif]">{t('myOrders.location')}</span>
                        {editingOrderId === order.id ? (
                          <div className="mt-1 space-y-2">
                            <Select
                              value={newPickupLocationId?.toString()}
                              onValueChange={(value) => setNewPickupLocationId(parseInt(value))}
                            >
                              <SelectTrigger className="w-full" data-testid={`select-location-mobile-${order.id}`}>
                                <SelectValue placeholder={t('myOrders.selectLocation')} />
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
                                {t('common.save')}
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
                                {t('common.cancel')}
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <span className="ml-1 text-gray-900 [font-family:'Inter',sans-serif]">
                            {order.location}
                          </span>
                        )}
                      </div>
                      {order.status === 'confirmed' && editingOrderId !== order.id && (canEditPickupLocation(order.date) || canDeleteOrder(order.date)) && (
                        <div className="flex gap-2 pt-2 justify-end">
                          <TooltipProvider>
                            {canEditPickupLocation(order.date) && (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleStartEdit(order)}
                                    className="h-8 w-8 p-0"
                                    aria-label={t('myOrders.editLocation')}
                                    data-testid={`button-edit-mobile-${order.id}`}
                                  >
                                    <Edit2 className="h-4 w-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>{t('myOrders.editLocation')}</p>
                                </TooltipContent>
                              </Tooltip>
                            )}
                            {canDeleteOrder(order.date) && (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleDeleteClick(order)}
                                    className="h-8 w-8 p-0"
                                    aria-label={t('myOrders.deleteOrder')}
                                    data-testid={`button-delete-mobile-${order.id}`}
                                  >
                                    <Trash2 className="h-4 w-4 text-red-600" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>{t('myOrders.deleteOrder')}</p>
                                </TooltipContent>
                              </Tooltip>
                            )}
                          </TooltipProvider>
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

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deletingOrderId !== null} onOpenChange={(open) => !open && setDeletingOrderId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('myOrders.confirmDeleteTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('myOrders.confirmDeleteMessage')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">
              {t('common.cancel')}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-red-600 hover:bg-red-700"
              data-testid="button-confirm-delete"
            >
              {deleteOrderMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                t('common.delete')
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
