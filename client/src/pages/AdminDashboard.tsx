import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ShoppingCart, Users, Building2, FileText, Truck, Download, BarChart3, Table, LogOut, Lock } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/context/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { Order } from "@shared/schema";

export const AdminDashboard = (): JSX.Element => {
  const { user, logout } = useAuth();
  const [location] = useLocation();

  const { data: orders = [], isLoading } = useQuery<Order[]>({
    queryKey: ['/api/admin/orders'],
    enabled: user?.role === 'admin',
  });

  const { data: organizations = [] } = useQuery({
    queryKey: ['/api/organizations'],
  });

  // Статистика заказов
  const totalOrders = orders.length;
  const pickedUpOrders = orders.filter(order => order.status === 'picked_up').length;
  const confirmedOrders = orders.filter(order => order.status === 'confirmed').length;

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

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <div className="w-64 bg-white border-r border-gray-200 flex flex-col">
        <div className="p-6">
          <h1 className="text-lg font-semibold text-gray-900">Управление</h1>
        </div>
        
        <nav className="flex-1 px-4 space-y-2 pb-24">
          {menuItems.map((item) => {
            const isActive = currentPage === item.id;
            const Icon = item.icon;
            
            return (
              <Link
                key={item.id}
                href={item.href}
                className={`flex items-center space-x-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive 
                    ? 'bg-red-600 text-white' 
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        <main className="flex-1 p-8">
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              Статистика заказов
            </h1>
            <p className="text-gray-600">
              Анализ заказов по дням, организациям и местам выдачи
            </p>
          </div>

          {/* Statistics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <Card className="border border-gray-200">
              <CardContent className="p-6">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                    <ShoppingCart className="w-6 h-6 text-red-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-600">Всего заказов</p>
                    <p className="text-2xl font-bold text-gray-900">{totalOrders.toLocaleString()}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border border-gray-200">
              <CardContent className="p-6">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                    <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-600">Подтверждено</p>
                    <p className="text-2xl font-bold text-gray-900">{confirmedOrders.toLocaleString()}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border border-gray-200">
              <CardContent className="p-6">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-600">Выдано</p>
                    <p className="text-2xl font-bold text-gray-900">{pickedUpOrders}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            <Card className="border border-gray-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">Заказы по дням</h3>
                  <Button variant="outline" size="sm">
                    <Download className="w-4 h-4 mr-2" />
                    Экспорт
                  </Button>
                </div>
                <div className="h-64 bg-gray-50 rounded-lg flex items-center justify-center text-gray-500">
                  График заказов по дням
                </div>
              </CardContent>
            </Card>

            <Card className="border border-gray-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">По организациям</h3>
                  <Button variant="outline" size="sm">
                    <Download className="w-4 h-4 mr-2" />
                    Экспорт
                  </Button>
                </div>
                <div className="h-64 bg-gray-50 rounded-lg flex items-center justify-center text-gray-500">
                  График по организациям
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Statistics by Pickup Location */}
          <Card className="border border-gray-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-900">Статистика по местам выдачи</h3>
                <div className="flex space-x-2">
                  <Button variant="outline" size="sm">
                    <BarChart3 className="w-4 h-4 mr-2" />
                    График
                  </Button>
                  <Button variant="outline" size="sm">
                    <Table className="w-4 h-4 mr-2" />
                    Таблица
                  </Button>
                </div>
              </div>
              <div className="h-64 bg-gray-50 rounded-lg flex items-center justify-center text-gray-500">
                Статистика по местам выдачи
              </div>
            </CardContent>
          </Card>
        </main>
      </div>

      {/* Fixed Footer - Left Bottom Corner */}
      <div className="fixed bottom-4 left-4 z-50 flex flex-col gap-2">
        <Link
          href="/admin/change-password"
          className="flex items-center space-x-2 px-4 py-2 bg-white rounded-lg shadow-lg border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
        >
          <Lock className="w-4 h-4" />
          <span>Изменить пароль</span>
        </Link>
        <Button
          onClick={logout}
          className="flex items-center justify-center space-x-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg shadow-lg"
          data-testid="button-logout"
        >
          <LogOut className="w-4 h-4" />
          <span>Выйти</span>
        </Button>
      </div>
    </div>
  );
};