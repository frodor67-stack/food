import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ShoppingCart, Users, Building2, FileText, Search, Filter, Download, LogOut, Lock, Trash2 } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/context/AuthContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Order } from "@shared/schema";
import { useLanguage } from '@/context/LanguageContext';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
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

export const AdminOrders = (): JSX.Element => {
  const { user, logout } = useAuth();
  const [location] = useLocation();
  const { t } = useLanguage();
  const [searchTerm, setSearchTerm] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [currentOrderPage, setCurrentOrderPage] = React.useState(1);
  const [deletingOrderId, setDeletingOrderId] = React.useState<number | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: orders = [], isLoading } = useQuery<Order[]>({
    queryKey: ['/api/admin/orders'],
    enabled: user?.role === 'admin',
  });

  const updateOrderStatusMutation = useMutation({
    mutationFn: async ({ orderId, status }: { orderId: number, status: string }) => {
      return await apiRequest(`/api/admin/orders/${orderId}/status`, "PUT", { status });
    },
    onSuccess: () => {
      toast({
        title: t('messages.statusUpdated'),
        description: t('messages.statusUpdateSuccess'),
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/orders'] });
    },
    onError: (error: any) => {
      toast({
        title: t('messages.updateError'),
        description: error.message || t('messages.statusUpdateFailed'),
        variant: "destructive",
      });
    },
  });

  const deleteOrderMutation = useMutation({
    mutationFn: async (orderId: number) => {
      return await apiRequest(`/api/orders/${orderId}`, 'DELETE');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/orders'] });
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

  // Проверяем, можно ли удалить заказ (для админов - проверка только времени)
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

  const handleDeleteClick = (order: Order) => {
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

  const filteredOrders = orders.filter(order => {
    const matchesSearch = order.notes?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         order.id.toString().includes(searchTerm);
    const matchesStatus = statusFilter === 'all' || order.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Pagination for orders
  const ORDERS_PER_PAGE = 25;
  const totalOrderPages = Math.ceil(filteredOrders.length / ORDERS_PER_PAGE);
  const startOrderIndex = (currentOrderPage - 1) * ORDERS_PER_PAGE;
  const endOrderIndex = startOrderIndex + ORDERS_PER_PAGE;
  const paginatedOrders = filteredOrders.slice(startOrderIndex, endOrderIndex);

  // Reset to page 1 when search/filter changes
  React.useEffect(() => {
    setCurrentOrderPage(1);
  }, [searchTerm, statusFilter]);

  // Clamp current page to valid range when total pages changes
  React.useEffect(() => {
    if (currentOrderPage > totalOrderPages && totalOrderPages > 0) {
      setCurrentOrderPage(totalOrderPages);
    }
  }, [totalOrderPages, currentOrderPage]);

  const currentPage = location.includes('/admin/users') ? 'users' :
                     location.includes('/admin/organizations') ? 'organizations' :
                     location.includes('/admin/reports') ? 'reports' : 'orders';

  const menuItems = [
    { id: 'orders', label: t('admin.orders'), icon: ShoppingCart, href: '/admin/orders' },
    { id: 'users', label: t('admin.users'), icon: Users, href: '/admin/users' },
    { id: 'organizations', label: t('admin.organizations'), icon: Building2, href: '/admin/organizations' },
    { id: 'reports', label: t('admin.reports'), icon: FileText, href: '/admin/reports' },
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed': return 'bg-red-100 text-red-700';
      case 'picked_up': return 'bg-green-100 text-green-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'confirmed': return t('myOrders.status.confirmed');
      case 'picked_up': return t('myOrders.status.picked_up');
      default: return status;
    }
  };

  const handleStatusChange = (orderId: number, newStatus: string) => {
    updateOrderStatusMutation.mutate({ orderId, status: newStatus });
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'confirmed': return t('myOrders.status.confirmed');
      case 'picked_up': return t('myOrders.status.picked_up');
      default: return status;
    }
  };


  return (
    <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row">
      {/* Sidebar - Desktop */}
      <div className="hidden md:flex md:w-64 bg-white border-r border-gray-200 flex-col">
        <div className="p-4 lg:p-6">
          <h1 className="text-base lg:text-lg font-semibold text-gray-900">{t('admin.management')}</h1>
        </div>
        
        <nav className="flex-1 px-3 lg:px-4 space-y-1 lg:space-y-2">
          {menuItems.map((item) => {
            const isActive = currentPage === item.id;
            const Icon = item.icon;
            
            return (
              <Link
                key={item.id}
                href={item.href}
                className={`flex items-center space-x-2 lg:space-x-3 px-2 lg:px-3 py-2 rounded-lg text-xs lg:text-sm font-medium transition-colors ${
                  isActive 
                    ? 'bg-red-600 text-white' 
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                <Icon className="w-4 h-4 lg:w-5 lg:h-5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Mobile Navigation */}
      <div className="md:hidden bg-white border-b border-gray-200">
        <div className="flex items-center justify-between p-4">
          <h1 className="text-lg font-semibold text-gray-900">{t('admin.management')}</h1>
          <Button variant="ghost" size="sm" onClick={logout} className="text-sm">
            <LogOut className="w-4 h-4 mr-1" />
            {t('common.logout')}
          </Button>
        </div>
        <nav className="flex overflow-x-auto pb-2 px-4 space-x-2">
          {menuItems.map((item) => {
            const isActive = currentPage === item.id;
            const Icon = item.icon;
            
            return (
              <Link
                key={item.id}
                href={item.href}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  isActive 
                    ? 'bg-red-600 text-white' 
                    : 'text-gray-600 bg-gray-100'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {/* Header with user actions */}
          <div className="flex justify-end items-center mb-6 gap-2">
            <LanguageSwitcher />
            <Link
              href="/admin/change-password"
              className="flex items-center space-x-2 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              data-testid="button-change-password"
            >
              <Lock className="w-4 h-4" />
              <span>{t('common.changePassword')}</span>
            </Link>
            <Button
              onClick={logout}
              variant="outline"
              size="sm"
              className="flex items-center space-x-2"
              data-testid="button-logout"
            >
              <LogOut className="w-4 h-4" />
              <span>{t('common.logout')}</span>
            </Button>
          </div>

          <div className="mb-6 sm:mb-8">
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mb-1 sm:mb-2">
              {t('admin.orders')}
            </h1>
            <p className="text-sm sm:text-base text-gray-600">
              {t('adminOrders.title')}
            </p>
          </div>

          {/* Filters and Search */}
          <Card className="border border-gray-200 mb-6 sm:mb-8">
            <CardContent className="p-4 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 sm:mb-6 gap-3">
                <h2 className="text-base sm:text-lg font-semibold text-gray-900">{t('common.filtersAndSearch')}</h2>
                <Button variant="outline" size="sm" className="text-xs sm:text-sm">
                  <Download className="w-3 h-3 sm:w-4 sm:h-4 mr-1.5 sm:mr-2" />
                  {t('common.export')}
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input
                    placeholder={t('common.searchPlaceholder')}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 text-sm"
                  />
                </div>

                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="text-sm">
                    <SelectValue placeholder={t('adminOrders.status')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t('adminOrders.allStatuses')}</SelectItem>
                    <SelectItem value="confirmed">{t('myOrders.status.confirmed')}</SelectItem>
                    <SelectItem value="picked_up">{t('myOrders.status.picked_up')}</SelectItem>
                  </SelectContent>
                </Select>

                <Button variant="outline" className="flex items-center text-xs sm:text-sm">
                  <Filter className="w-3 h-3 sm:w-4 sm:h-4 mr-1.5 sm:mr-2" />
                  {t('common.additionalFilters')}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Orders Statistics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6 mb-6 sm:mb-8">
            <Card className="border border-gray-200">
              <CardContent className="p-4 sm:p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs sm:text-sm font-medium text-gray-600">{t('adminDashboard.totalOrders')}</p>
                    <p className="text-xl sm:text-2xl font-bold text-gray-900">{orders.length}</p>
                  </div>
                  <div className="w-10 h-10 sm:w-12 sm:h-12 bg-red-100 rounded-lg flex items-center justify-center">
                    <ShoppingCart className="w-5 h-5 sm:w-6 sm:h-6 text-red-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border border-gray-200">
              <CardContent className="p-4 sm:p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs sm:text-sm font-medium text-gray-600">{t('adminDashboard.confirmed')}</p>
                    <p className="text-xl sm:text-2xl font-bold text-blue-600">
                      {orders.filter(o => o.status === 'confirmed').length}
                    </p>
                  </div>
                  <div className="w-10 h-10 sm:w-12 sm:h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <span className="text-blue-600 text-lg sm:text-xl font-bold">⏱</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border border-gray-200">
              <CardContent className="p-4 sm:p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs sm:text-sm font-medium text-gray-600">{t('adminDashboard.issued')}</p>
                    <p className="text-xl sm:text-2xl font-bold text-green-600">
                      {orders.filter(o => o.status === 'picked_up').length}
                    </p>
                  </div>
                  <div className="w-10 h-10 sm:w-12 sm:h-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <span className="text-green-600 text-lg sm:text-xl font-bold">✓</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border border-gray-200">
              <CardContent className="p-4 sm:p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs sm:text-sm font-medium text-gray-600">{t('common.today')}</p>
                    <p className="text-xl sm:text-2xl font-bold text-gray-600">
                      {orders.filter(o => o.date === new Date().toISOString().split('T')[0]).length}
                    </p>
                  </div>
                  <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gray-100 rounded-lg flex items-center justify-center">
                    <span className="text-gray-600 text-lg sm:text-xl font-bold">📅</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Orders Table */}
          <Card className="border border-gray-200">
            <CardContent className="p-4 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 sm:mb-6 gap-2">
                <h2 className="text-base sm:text-lg font-semibold text-gray-900">{t('adminOrders.ordersList')}</h2>
                <div className="flex items-center space-x-2">
                  <span className="text-xs sm:text-sm text-gray-600">
                    {t('common.updated')}: {new Date().toLocaleDateString('ru-RU')} {new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                </div>
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">{t('common.orderNumber')}</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">{t('common.dateTime')}</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">{t('adminOrders.mealType')}</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">{t('profile.organization')}</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">{t('adminOrders.employee')}</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">{t('adminOrders.status')}</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">{t('common.actions')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoading ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-gray-500">
                          {t('common.loadingOrders')}
                        </td>
                      </tr>
                    ) : paginatedOrders.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-gray-500">
                          {t('common.ordersNotFound')}
                        </td>
                      </tr>
                    ) : (
                      paginatedOrders.map((order) => (
                        <tr key={order.id} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="py-4 px-4 text-sm font-medium text-gray-900">#{order.id.toString().padStart(4, '0')}</td>
                          <td className="py-4 px-4 text-sm text-gray-600">
                            <div>
                              <div>{order.deliveryTime ? new Date(order.deliveryTime).toLocaleDateString() : order.createdAt && new Date(order.createdAt).toLocaleDateString()}</div>
                              <div className="text-xs text-gray-500">{order.deliveryTime ? new Date(order.deliveryTime).toLocaleTimeString() : order.createdAt && new Date(order.createdAt).toLocaleTimeString()}</div>
                            </div>
                          </td>
                          <td className="py-4 px-4 text-sm text-gray-600">
                            {order.mealType === 'breakfast' && t('order.breakfast')}
                            {order.mealType === 'lunch' && t('order.lunch')}
                            {order.mealType === 'dinner' && t('order.dinner')}
                            {order.mealType === 'night' && t('order.nightShift')}
                          </td>
                          <td className="py-4 px-4 text-sm text-gray-600">{(order as any).organization?.name || t('common.notSpecified')}</td>
                          <td className="py-4 px-4 text-sm text-gray-600">{(order as any).user?.fullName || `${t('common.user')} ${order.userId}`}</td>
                          <td className="py-4 px-4">
                            <Select 
                              value={order.status} 
                              onValueChange={(newStatus) => handleStatusChange(order.id, newStatus)}
                              disabled={updateOrderStatusMutation.isPending}
                            >
                              <SelectTrigger className="w-32">
                                <SelectValue>
                                  <Badge className={`${getStatusColor(order.status)} border-0`}>
                                    {getStatusLabel(order.status)}
                                  </Badge>
                                </SelectValue>
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="confirmed">{t('myOrders.status.confirmed')}</SelectItem>
                                <SelectItem value="picked_up">{t('myOrders.status.picked_up')}</SelectItem>
                              </SelectContent>
                            </Select>
                          </td>
                          <td className="py-4 px-4">
                            <div className="flex gap-2">
                              <Button variant="outline" size="sm">
                                {t('common.details')}
                              </Button>
                              {canDeleteOrder(order.date) && (
                                <Button 
                                  variant="ghost" 
                                  size="sm"
                                  onClick={() => handleDeleteClick(order)}
                                  data-testid={`button-delete-admin-${order.id}`}
                                >
                                  <Trash2 className="h-4 w-4 text-red-600" />
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card View */}
              <div className="md:hidden space-y-3">
                {isLoading ? (
                  <div className="py-8 text-center text-sm text-gray-500">
                    {t('common.loadingOrders')}
                  </div>
                ) : paginatedOrders.length === 0 ? (
                  <div className="py-8 text-center text-sm text-gray-500">
                    {t('common.ordersNotFound')}
                  </div>
                ) : (
                  paginatedOrders.map((order) => (
                    <div key={order.id} className="p-4 bg-gray-50 rounded-lg space-y-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="text-sm font-semibold text-gray-900">
                            {t('common.order')} #{order.id.toString().padStart(4, '0')}
                          </p>
                          <p className="text-xs text-gray-600 mt-1">
                            {order.deliveryTime ? new Date(order.deliveryTime).toLocaleDateString() : order.createdAt && new Date(order.createdAt).toLocaleDateString()} • {order.deliveryTime ? new Date(order.deliveryTime).toLocaleTimeString() : order.createdAt && new Date(order.createdAt).toLocaleTimeString()}
                          </p>
                        </div>
                        <Badge className={`${getStatusColor(order.status)} border-0 text-xs`}>
                          {getStatusLabel(order.status)}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="text-gray-600">{t('common.type')}:</span>
                          <span className="ml-1 text-gray-900">
                            {order.mealType === 'breakfast' && t('order.breakfast')}
                            {order.mealType === 'lunch' && t('order.lunch')}
                            {order.mealType === 'dinner' && t('order.dinner')}
                            {order.mealType === 'night' && t('order.nightShift')}
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-600">{t('profile.organization')}:</span>
                          <span className="ml-1 text-gray-900">{(order as any).organization?.name || t('common.notSpecified')}</span>
                        </div>
                      </div>
                      <div className="text-xs">
                        <span className="text-gray-600">{t('adminOrders.employee')}:</span>
                        <span className="ml-1 text-gray-900">{(order as any).user?.fullName || `${t('common.user')} ${order.userId}`}</span>
                      </div>
                      <div className="flex gap-2 pt-2">
                        <Select 
                          value={order.status} 
                          onValueChange={(newStatus) => handleStatusChange(order.id, newStatus)}
                          disabled={updateOrderStatusMutation.isPending}
                        >
                          <SelectTrigger className="flex-1 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="confirmed">{t('myOrders.status.confirmed')}</SelectItem>
                            <SelectItem value="picked_up">{t('myOrders.status.picked_up')}</SelectItem>
                          </SelectContent>
                        </Select>
                        {canDeleteOrder(order.date) && (
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  onClick={() => handleDeleteClick(order)}
                                  className="h-8 w-8 p-0"
                                  aria-label={t('myOrders.deleteOrder')}
                                  data-testid={`button-delete-admin-mobile-${order.id}`}
                                >
                                  <Trash2 className="h-4 w-4 text-red-600" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>{t('myOrders.deleteOrder')}</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Pagination */}
              {filteredOrders.length > 0 && (
                <div className="mt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between border-t border-gray-200 pt-4 gap-3">
                  <div className="text-xs sm:text-sm text-gray-600">
                    {t('adminOrders.showing')} {startOrderIndex + 1}-{Math.min(endOrderIndex, filteredOrders.length)} {t('adminOrders.of')} {filteredOrders.length}
                  </div>
                  {totalOrderPages > 1 && (
                    <div className="flex items-center space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentOrderPage(prev => Math.max(1, prev - 1))}
                        disabled={currentOrderPage === 1}
                        className="text-xs"
                      >
                        {t('common.back')}
                      </Button>
                      <div className="flex items-center space-x-1">
                        {Array.from({ length: totalOrderPages }, (_, i) => i + 1).map(page => {
                          if (
                            page === 1 ||
                            page === totalOrderPages ||
                            (page >= currentOrderPage - 1 && page <= currentOrderPage + 1)
                          ) {
                            return (
                              <Button
                                key={page}
                                variant={page === currentOrderPage ? "default" : "outline"}
                                size="sm"
                                onClick={() => setCurrentOrderPage(page)}
                                className={`text-xs w-8 h-8 p-0 ${page === currentOrderPage ? 'bg-red-600 hover:bg-red-700 text-white' : ''}`}
                              >
                                {page}
                              </Button>
                            );
                          } else if (
                            page === currentOrderPage - 2 ||
                            page === currentOrderPage + 2
                          ) {
                            return <span key={page} className="text-gray-400">...</span>;
                          }
                          return null;
                        })}
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentOrderPage(prev => Math.min(totalOrderPages, prev + 1))}
                        disabled={currentOrderPage === totalOrderPages}
                        className="text-xs"
                      >
                        {t('adminOrders.next')}
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </main>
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
            <AlertDialogCancel data-testid="button-cancel-delete-admin">
              {t('common.cancel')}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-red-600 hover:bg-red-700"
              data-testid="button-confirm-delete-admin"
            >
              {t('common.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};