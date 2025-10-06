import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2 } from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/context/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { ru } from "date-fns/locale";

interface Order {
  id: number;
  userId: number;
  mealType: string;
  location: string;
  date: string;
  status: string;
  notes?: string;
  createdAt: string;
}

const mealTypeNames: Record<string, string> = {
  breakfast: "Завтрак",
  lunch: "Обед", 
  dinner: "Ужин",
  night: "Ночной обед"
};

const statusNames: Record<string, string> = {
  pending: "Ожидает",
  confirmed: "Подтвержден",
  preparing: "Готовится",
  ready: "Готов",
  completed: "Получен",
  cancelled: "Отменен"
};

const statusColors: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-700",
  confirmed: "bg-blue-100 text-blue-700",
  preparing: "bg-orange-100 text-orange-700",
  ready: "bg-purple-100 text-purple-700",
  completed: "bg-green-100 text-green-700",
  cancelled: "bg-red-100 text-red-700"
};

export const MyOrders = (): JSX.Element => {
  const { user, logout } = useAuth();
  
  const { data: orders = [], isLoading } = useQuery<Order[]>({
    queryKey: [`/api/orders/${user?.id}`],
    enabled: !!user?.id,
  });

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
            История ваших заказов
          </p>
        </div>

        {/* Orders List */}
        <Card className="border border-gray-200">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 [font-family:'Inter',sans-serif] mb-6">
              Заказы
            </h3>
            
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
              </div>
            ) : orders.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-gray-500 [font-family:'Inter',sans-serif]">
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
                {/* Table Header */}
                <div className="grid grid-cols-6 gap-4 pb-4 border-b border-gray-200">
                  <div className="text-sm font-medium text-gray-600 [font-family:'Inter',sans-serif]">ID</div>
                  <div className="text-sm font-medium text-gray-600 [font-family:'Inter',sans-serif]">Тип</div>
                  <div className="text-sm font-medium text-gray-600 [font-family:'Inter',sans-serif]">Место</div>
                  <div className="text-sm font-medium text-gray-600 [font-family:'Inter',sans-serif]">Дата</div>
                  <div className="text-sm font-medium text-gray-600 [font-family:'Inter',sans-serif]">Статус</div>
                  <div className="text-sm font-medium text-gray-600 [font-family:'Inter',sans-serif]">Действие</div>
                </div>

                {/* Table Rows */}
                <div className="space-y-4 pt-4">
                  {orders.map((order) => (
                    <div key={order.id} className="grid grid-cols-6 gap-4 items-center py-3 hover:bg-gray-50 rounded-lg px-2">
                      <div className="text-sm font-medium text-gray-900 [font-family:'Inter',sans-serif]">
                        #{order.id}
                      </div>
                      <div className="text-sm text-gray-600 [font-family:'Inter',sans-serif]">
                        {mealTypeNames[order.mealType] || order.mealType}
                      </div>
                      <div className="text-sm text-gray-600 [font-family:'Inter',sans-serif]">
                        {order.location}
                      </div>
                      <div className="text-sm text-gray-600 [font-family:'Inter',sans-serif]">
                        {format(new Date(order.date), 'dd.MM.yyyy', { locale: ru })}
                      </div>
                      <div>
                        <Badge className={`${statusColors[order.status] || 'bg-gray-100 text-gray-700'} border-0 font-medium [font-family:'Inter',sans-serif]`}>
                          {statusNames[order.status] || order.status}
                        </Badge>
                      </div>
                      <div>
                        <Button 
                          size="sm" 
                          variant="outline"
                          className="[font-family:'Inter',sans-serif]"
                          data-testid={`button-pickup-${order.id}`}
                        >
                          Получить {mealTypeNames[order.mealType] || order.mealType}
                        </Button>
                      </div>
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
