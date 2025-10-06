import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ShoppingCart, Users, Building2, FileText, Truck, Search, Filter, Download, LogOut } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/context/AuthContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Order } from "@shared/schema";

export const AdminOrders = (): JSX.Element => {
  const { user, logout } = useAuth();
  const [location] = useLocation();
  const [searchTerm, setSearchTerm] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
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
        title: "Статус обновлен",
        description: "Статус заказа успешно изменен",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/orders'] });
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка обновления",
        description: error.message || "Не удалось обновить статус заказа",
        variant: "destructive",
      });
    },
  });

  const filteredOrders = orders.filter(order => {
    const matchesSearch = order.notes?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         order.id.toString().includes(searchTerm);
    const matchesStatus = statusFilter === 'all' || order.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const currentPage = location.includes('/admin/users') ? 'users' :
                     location.includes('/admin/organizations') ? 'organizations' :
                     location.includes('/admin/reports') ? 'reports' :
                     location.includes('/admin/pickup') ? 'pickup' : 'orders';

  const menuItems = [
    { id: 'orders', label: 'Заказы', icon: ShoppingCart, href: '/admin/orders' },
    { id: 'users', label: 'Пользователи', icon: Users, href: '/admin/users' },
    { id: 'organizations', label: 'Организации', icon: Building2, href: '/admin/organizations' },
    { id: 'reports', label: 'Отчеты', icon: FileText, href: '/admin/reports' },
    { id: 'pickup', label: 'Выдача заказов', icon: Truck, href: '/admin/pickup' },
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-700';
      case 'confirmed': return 'bg-blue-100 text-blue-700';
      case 'preparing': return 'bg-orange-100 text-orange-700';
      case 'ready': return 'bg-green-100 text-green-700';
      case 'completed': return 'bg-gray-100 text-gray-700';
      case 'cancelled': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'pending': return 'Ожидает';
      case 'confirmed': return 'Подтвержден';
      case 'preparing': return 'Готовится';
      case 'ready': return 'Готов';
      case 'completed': return 'Выдан';
      case 'cancelled': return 'Отменен';
      default: return status;
    }
  };

  const handleStatusChange = (orderId: number, newStatus: string) => {
    updateOrderStatusMutation.mutate({ orderId, status: newStatus });
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending': return 'Ожидает';
      case 'confirmed': return 'Подтвержден';
      case 'preparing': return 'Готовится';
      case 'ready': return 'Готов';
      case 'completed': return 'Выдан';
      case 'cancelled': return 'Отменен';
      default: return status;
    }
  };

  const mockOrders = [
    {
      id: 1,
      userId: 1,
      date: "12.06.2025",
      time: "14:30",
      mealType: "Обед",
      organization: "ООО \"Технологии\"",
      employee: "Иванов И.И.",
      status: "ready",
      items: ["Борщ", "Котлета", "Компот"]
    },
    {
      id: 2,
      userId: 2,
      date: "12.06.2025",
      time: "13:15",
      mealType: "Обед",
      organization: "АО \"Производство\"",
      employee: "Петрова А.С.",
      status: "preparing",
      items: ["Суп", "Рыба", "Чай"]
    },
    {
      id: 3,
      userId: 3,
      date: "12.06.2025",
      time: "12:45",
      mealType: "Завтрак",
      organization: "ИП Сидоров",
      employee: "Сидоров П.А.",
      status: "completed",
      items: ["Каша", "Яйцо", "Кофе"]
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row">
      {/* Sidebar - Desktop */}
      <div className="hidden md:flex md:w-64 bg-white border-r border-gray-200 flex-col">
        <div className="p-4 lg:p-6">
          <h1 className="text-base lg:text-lg font-semibold text-gray-900">Управление</h1>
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
                    ? 'bg-blue-600 text-white' 
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                <Icon className="w-4 h-4 lg:w-5 lg:h-5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 lg:p-4 border-t border-gray-200">
          <Button
            variant="ghost"
            size="sm"
            onClick={logout}
            className="w-full justify-start text-xs lg:text-sm text-gray-600 hover:text-gray-900"
          >
            <LogOut className="w-3 h-3 lg:w-4 lg:h-4 mr-2" />
            Выйти
          </Button>
        </div>
      </div>

      {/* Mobile Navigation */}
      <div className="md:hidden bg-white border-b border-gray-200">
        <div className="flex items-center justify-between p-4">
          <h1 className="text-lg font-semibold text-gray-900">Управление</h1>
          <Button variant="ghost" size="sm" onClick={logout} className="text-sm">
            <LogOut className="w-4 h-4 mr-1" />
            Выйти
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
                    ? 'bg-blue-600 text-white' 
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
          <div className="mb-6 sm:mb-8">
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mb-1 sm:mb-2">
              Заказы
            </h1>
            <p className="text-sm sm:text-base text-gray-600">
              Управление заказами пользователей и отслеживание статусов
            </p>
          </div>

          {/* Filters and Search */}
          <Card className="border border-gray-200 mb-6 sm:mb-8">
            <CardContent className="p-4 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 sm:mb-6 gap-3">
                <h2 className="text-base sm:text-lg font-semibold text-gray-900">Фильтры и поиск</h2>
                <Button variant="outline" size="sm" className="text-xs sm:text-sm">
                  <Download className="w-3 h-3 sm:w-4 sm:h-4 mr-1.5 sm:mr-2" />
                  Экспорт
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input
                    placeholder="Поиск..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 text-sm"
                  />
                </div>

                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="text-sm">
                    <SelectValue placeholder="Статус заказа" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Все статусы</SelectItem>
                    <SelectItem value="pending">Ожидает</SelectItem>
                    <SelectItem value="confirmed">Подтвержден</SelectItem>
                    <SelectItem value="preparing">Готовится</SelectItem>
                    <SelectItem value="ready">Готов</SelectItem>
                    <SelectItem value="completed">Выдан</SelectItem>
                    <SelectItem value="cancelled">Отменен</SelectItem>
                  </SelectContent>
                </Select>

                <Button variant="outline" className="flex items-center text-xs sm:text-sm">
                  <Filter className="w-3 h-3 sm:w-4 sm:h-4 mr-1.5 sm:mr-2" />
                  Доп. фильтры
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
                    <p className="text-xs sm:text-sm font-medium text-gray-600">Всего заказов</p>
                    <p className="text-xl sm:text-2xl font-bold text-gray-900">{orders.length}</p>
                  </div>
                  <div className="w-10 h-10 sm:w-12 sm:h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <ShoppingCart className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border border-gray-200">
              <CardContent className="p-4 sm:p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs sm:text-sm font-medium text-gray-600">Готовых</p>
                    <p className="text-xl sm:text-2xl font-bold text-green-600">34</p>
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
                    <p className="text-xs sm:text-sm font-medium text-gray-600">В процессе</p>
                    <p className="text-xl sm:text-2xl font-bold text-orange-600">67</p>
                  </div>
                  <div className="w-10 h-10 sm:w-12 sm:h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                    <span className="text-orange-600 text-lg sm:text-xl font-bold">⏱</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border border-gray-200">
              <CardContent className="p-4 sm:p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs sm:text-sm font-medium text-gray-600">Выданных</p>
                    <p className="text-xl sm:text-2xl font-bold text-gray-600">1,146</p>
                  </div>
                  <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gray-100 rounded-lg flex items-center justify-center">
                    <span className="text-gray-600 text-lg sm:text-xl font-bold">📦</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Orders Table */}
          <Card className="border border-gray-200">
            <CardContent className="p-4 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 sm:mb-6 gap-2">
                <h2 className="text-base sm:text-lg font-semibold text-gray-900">Список заказов</h2>
                <div className="flex items-center space-x-2">
                  <span className="text-xs sm:text-sm text-gray-600">Обновлено: 12.06.2025 11:58</span>
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                </div>
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">№ заказа</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Дата/Время</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Тип питания</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Организация</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Сотрудник</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Статус</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Действия</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoading ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-gray-500">
                          Загрузка заказов...
                        </td>
                      </tr>
                    ) : filteredOrders.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-gray-500">
                          Заказы не найдены
                        </td>
                      </tr>
                    ) : (
                      filteredOrders.map((order) => (
                        <tr key={order.id} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="py-4 px-4 text-sm font-medium text-gray-900">#{order.id.toString().padStart(4, '0')}</td>
                          <td className="py-4 px-4 text-sm text-gray-600">
                            <div>
                              <div>{order.deliveryTime ? new Date(order.deliveryTime).toLocaleDateString() : order.createdAt && new Date(order.createdAt).toLocaleDateString()}</div>
                              <div className="text-xs text-gray-500">{order.deliveryTime ? new Date(order.deliveryTime).toLocaleTimeString() : order.createdAt && new Date(order.createdAt).toLocaleTimeString()}</div>
                            </div>
                          </td>
                          <td className="py-4 px-4 text-sm text-gray-600">Питание</td>
                          <td className="py-4 px-4 text-sm text-gray-600">Организация</td>
                          <td className="py-4 px-4 text-sm text-gray-600">Пользователь {order.userId}</td>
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
                                <SelectItem value="pending">Ожидает</SelectItem>
                                <SelectItem value="confirmed">Подтвержден</SelectItem>
                                <SelectItem value="preparing">Готовится</SelectItem>
                                <SelectItem value="ready">Готов</SelectItem>
                                <SelectItem value="completed">Выдан</SelectItem>
                                <SelectItem value="cancelled">Отменен</SelectItem>
                              </SelectContent>
                            </Select>
                          </td>
                          <td className="py-4 px-4">
                            <div className="flex items-center space-x-2">
                              <Button variant="outline" size="sm">
                                Детали
                              </Button>
                              {order.status === 'ready' && (
                                <Button 
                                  size="sm" 
                                  className="bg-green-600 hover:bg-green-700 text-white"
                                  onClick={() => handleStatusChange(order.id, 'completed')}
                                >
                                  Выдать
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
                    Загрузка заказов...
                  </div>
                ) : filteredOrders.length === 0 ? (
                  <div className="py-8 text-center text-sm text-gray-500">
                    Заказы не найдены
                  </div>
                ) : (
                  filteredOrders.map((order) => (
                    <div key={order.id} className="p-4 bg-gray-50 rounded-lg space-y-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="text-sm font-semibold text-gray-900">
                            Заказ #{order.id.toString().padStart(4, '0')}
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
                          <span className="text-gray-600">Пользователь:</span>
                          <span className="ml-1 text-gray-900">ID {order.userId}</span>
                        </div>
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
                            <SelectItem value="pending">Ожидает</SelectItem>
                            <SelectItem value="confirmed">Подтвержден</SelectItem>
                            <SelectItem value="preparing">Готовится</SelectItem>
                            <SelectItem value="ready">Готов</SelectItem>
                            <SelectItem value="completed">Выдан</SelectItem>
                            <SelectItem value="cancelled">Отменен</SelectItem>
                          </SelectContent>
                        </Select>
                        {order.status === 'ready' && (
                          <Button 
                            size="sm" 
                            className="bg-green-600 hover:bg-green-700 text-white text-xs"
                            onClick={() => handleStatusChange(order.id, 'completed')}
                          >
                            Выдать
                          </Button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mt-4 sm:mt-6 gap-3">
                <p className="text-xs sm:text-sm text-gray-600">Показано 3 из 1247 заказов</p>
                <div className="flex items-center justify-center sm:justify-end space-x-1 sm:space-x-2">
                  <Button variant="outline" size="sm" className="text-xs">Пред.</Button>
                  <Button size="sm" className="bg-blue-600 text-white text-xs">1</Button>
                  <Button variant="outline" size="sm" className="text-xs">2</Button>
                  <Button variant="outline" size="sm" className="text-xs">3</Button>
                  <Button variant="outline" size="sm" className="text-xs">След.</Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  );
};