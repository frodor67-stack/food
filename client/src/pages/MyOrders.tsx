import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ShoppingCart, CheckCircle, Clock, MapPin, Calendar } from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/context/AuthContext";

const orderStats = {
  total: 47,
  completed: 35
};

const recentOrders = [
  {
    id: "#1234",
    type: "Канцелярия",
    location: "Офис 301",
    date: "12.06.2025",
    status: "Получен",
    statusColor: "bg-green-100 text-green-700"
  },
  {
    id: "#1233", 
    type: "Техника",
    location: "Склад А",
    date: "11.06.2025",
    status: "Неполучен",
    statusColor: "bg-red-100 text-red-700"
  },
  {
    id: "#1232",
    type: "Мебель", 
    location: "Офис 205",
    date: "10.06.2025",
    status: "Получен",
    statusColor: "bg-green-100 text-green-700"
  }
];

export const MyOrders = (): JSX.Element => {
  const { user, logout } = useAuth();
  
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <div className="flex items-center justify-center w-8 h-8 bg-blue-600 rounded-lg">
                <img
                  className="w-4 h-5"
                  alt="Logo"
                  src="/figmaAssets/frame.svg"
                />
              </div>
              <span className="text-lg font-semibold text-gray-900 [font-family:'Inter',sans-serif]">FoodOrder</span>
            </div>
            
            <nav className="flex space-x-8">
              <Link href="/create-order" className="text-gray-600 font-medium [font-family:'Inter',sans-serif] hover:text-gray-900 pb-4">
                Создать заказ
              </Link>
              <Link href="/my-orders" className="text-blue-600 font-medium [font-family:'Inter',sans-serif] border-b-2 border-blue-600 pb-4">
                Мои заказы
              </Link>
              <Link href="/pickup" className="text-gray-600 font-medium [font-family:'Inter',sans-serif] hover:text-gray-900 pb-4">
                Получение заказа
              </Link>
            </nav>

            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center text-xs font-medium text-gray-600">
                {user?.username?.slice(0, 2).toUpperCase()}
              </div>
              <Button variant="ghost" size="sm" onClick={logout}>
                Выйти
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 [font-family:'Inter',sans-serif] mb-2">
            Мои заказы
          </h1>
          <p className="text-gray-600 [font-family:'Inter',sans-serif]">
            Отчет по заказам и статистика
          </p>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <Card className="border border-gray-200">
            <CardContent className="p-6">
              <div className="flex items-center space-x-4">
                <div className="flex items-center justify-center w-12 h-12 bg-blue-100 rounded-xl">
                  <ShoppingCart className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600 [font-family:'Inter',sans-serif] mb-1">
                    Всего заказов
                  </p>
                  <p className="text-3xl font-bold text-gray-900 [font-family:'Inter',sans-serif]">
                    {orderStats.total}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border border-gray-200">
            <CardContent className="p-6">
              <div className="flex items-center space-x-4">
                <div className="flex items-center justify-center w-12 h-12 bg-green-100 rounded-xl">
                  <CheckCircle className="w-6 h-6 text-green-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600 [font-family:'Inter',sans-serif] mb-1">
                    Выполнено
                  </p>
                  <p className="text-3xl font-bold text-gray-900 [font-family:'Inter',sans-serif]">
                    {orderStats.completed}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts Placeholders */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <Card className="border border-gray-200">
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 [font-family:'Inter',sans-serif] mb-4">
                Виды заказов
              </h3>
              <div className="h-48 flex items-center justify-center bg-gray-50 rounded-lg">
                <p className="text-gray-500 [font-family:'Inter',sans-serif]">График будет отображен здесь</p>
              </div>
            </CardContent>
          </Card>

          <Card className="border border-gray-200">
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 [font-family:'Inter',sans-serif] mb-4">
                Места заказов
              </h3>
              <div className="h-48 flex items-center justify-center bg-gray-50 rounded-lg">
                <p className="text-gray-500 [font-family:'Inter',sans-serif]">График будет отображен здесь</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Orders by Days Chart */}
        <Card className="border border-gray-200 mb-8">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 [font-family:'Inter',sans-serif] mb-4">
              Заказы по дням
            </h3>
            <div className="h-64 flex items-center justify-center bg-gray-50 rounded-lg">
              <p className="text-gray-500 [font-family:'Inter',sans-serif]">График заказов по дням</p>
            </div>
          </CardContent>
        </Card>

        {/* Recent Orders */}
        <Card className="border border-gray-200">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 [font-family:'Inter',sans-serif] mb-6">
              Последние заказы
            </h3>
            
            {/* Table Header */}
            <div className="grid grid-cols-5 gap-4 pb-4 border-b border-gray-200">
              <div className="text-sm font-medium text-gray-600 [font-family:'Inter',sans-serif]">ID</div>
              <div className="text-sm font-medium text-gray-600 [font-family:'Inter',sans-serif]">Тип</div>
              <div className="text-sm font-medium text-gray-600 [font-family:'Inter',sans-serif]">Место</div>
              <div className="text-sm font-medium text-gray-600 [font-family:'Inter',sans-serif]">Дата</div>
              <div className="text-sm font-medium text-gray-600 [font-family:'Inter',sans-serif]">Статус</div>
            </div>

            {/* Table Rows */}
            <div className="space-y-4 pt-4">
              {recentOrders.map((order) => (
                <div key={order.id} className="grid grid-cols-5 gap-4 items-center py-3 hover:bg-gray-50 rounded-lg px-2">
                  <div className="text-sm font-medium text-gray-900 [font-family:'Inter',sans-serif]">
                    {order.id}
                  </div>
                  <div className="text-sm text-gray-600 [font-family:'Inter',sans-serif]">
                    {order.type}
                  </div>
                  <div className="text-sm text-gray-600 [font-family:'Inter',sans-serif]">
                    {order.location}
                  </div>
                  <div className="text-sm text-gray-600 [font-family:'Inter',sans-serif]">
                    {order.date}
                  </div>
                  <div>
                    <Badge className={`${order.statusColor} border-0 font-medium [font-family:'Inter',sans-serif]`}>
                      {order.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};