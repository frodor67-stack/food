import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { LogOut, Package, Calendar, User } from "lucide-react";
import { format } from "date-fns";
import { ru } from "date-fns/locale";
import type { PickupLocation } from "@shared/schema";

const statusTranslation: Record<string, string> = {
  confirmed: "Подтвержден",
  picked_up: "Выдан"
};

const mealTypeTranslation: Record<string, string> = {
  breakfast: "Завтрак",
  lunch: "Обед",
  dinner: "Ужин",
  night: "Ночной обед"
};

const statusColors: Record<string, string> = {
  confirmed: "bg-blue-100 text-blue-800",
  picked_up: "bg-green-100 text-green-800"
};

function getCurrentMealTypeInfo(): { type: string; label: string; timeRange: string } {
  const now = new Date();
  const hours = now.getHours();
  
  if (hours >= 7 && hours < 11) {
    return { type: 'breakfast', label: 'Завтрак', timeRange: '7:00 - 11:00' };
  } else if (hours >= 11 && hours < 17) {
    return { type: 'lunch', label: 'Обед', timeRange: '11:00 - 17:00' };
  } else if (hours >= 17 && hours < 22) {
    return { type: 'dinner', label: 'Ужин', timeRange: '17:00 - 22:00' };
  } else {
    return { type: 'night', label: 'Ночной обед', timeRange: '22:00 - 7:00' };
  }
}

export default function OperatorOrders() {
  const { user, logout } = useAuth();
  const [, setLocation] = useLocation();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  
  const currentMealInfo = getCurrentMealTypeInfo();

  // Если пользователь не оператор, перенаправляем
  if (!user || user.role !== "operator") {
    setLocation("/operator/login");
    return null;
  }

  // Получаем информацию о месте выдачи оператора
  const { data: pickupLocation } = useQuery<PickupLocation>({
    queryKey: ['/api/pickup-locations', user.pickupLocationId],
    queryFn: async () => {
      const response = await fetch(`/api/pickup-locations`);
      if (!response.ok) throw new Error('Failed to fetch pickup locations');
      const locations = await response.json();
      return locations.find((loc: PickupLocation) => loc.id === user.pickupLocationId);
    },
    enabled: !!user.pickupLocationId,
  });

  // Получаем заказы для точки выдачи оператора
  const { data: orders, isLoading } = useQuery({
    queryKey: ["/api/operator/orders", user.pickupLocationId, statusFilter],
    enabled: !!user.pickupLocationId,
    queryFn: async () => {
      const params = new URLSearchParams({
        pickupLocationId: user.pickupLocationId?.toString() || "",
      });
      
      if (statusFilter !== "all") {
        params.append("status", statusFilter);
      }
      
      const response = await fetch(`/api/operator/orders?${params}`);
      if (!response.ok) throw new Error("Failed to fetch orders");
      return response.json();
    },
  });

  const handleLogout = () => {
    logout();
    setLocation("/operator/login");
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Панель оператора</h1>
              <p className="text-sm text-gray-600 mt-1">
                {user.fullName} • Точка выдачи: {pickupLocation?.name || 'Загрузка...'}
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                onClick={() => setLocation("/operator/profile")}
                variant="outline"
                className="text-gray-700 border-gray-300"
                data-testid="button-profile"
              >
                <User className="w-4 h-4 mr-2" />
                Профиль
              </Button>
              <Button
                onClick={() => setLocation("/operator/issue")}
                className="bg-red-600 hover:bg-red-700 text-white"
                data-testid="button-issue-orders"
              >
                <Package className="w-4 h-4 mr-2" />
                Выдать заказ
              </Button>
              <Button
                onClick={handleLogout}
                variant="outline"
                className="text-gray-700 border-gray-300"
                data-testid="button-logout"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Выход
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Card>
          <CardHeader>
            <div className="flex flex-col gap-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <CardTitle className="text-xl font-semibold">
                  Список заказов
                </CardTitle>
                
                <div className="flex flex-col sm:flex-row gap-2">
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-full sm:w-48" data-testid="select-status-filter">
                      <SelectValue placeholder="Фильтр по статусу" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Все статусы</SelectItem>
                      <SelectItem value="confirmed">Подтвержден</SelectItem>
                      <SelectItem value="picked_up">Выдан</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="w-4 h-4 text-blue-600" />
                  <span className="font-medium text-blue-900">Текущий период выдачи:</span>
                  <span className="text-blue-700">{currentMealInfo.label}</span>
                  <span className="text-blue-600">({currentMealInfo.timeRange})</span>
                  <span className="text-blue-600 ml-2">• {format(new Date(), "d MMMM yyyy", { locale: ru })}</span>
                </div>
              </div>
            </div>
          </CardHeader>
          
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : orders && orders.length > 0 ? (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>Сотрудник</TableHead>
                      <TableHead>Табельный №</TableHead>
                      <TableHead>Тип питания</TableHead>
                      <TableHead>Дата</TableHead>
                      <TableHead>Статус</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {orders.map((order: any) => (
                      <TableRow key={order.id} data-testid={`row-order-${order.id}`}>
                        <TableCell className="font-medium">#{order.id}</TableCell>
                        <TableCell>{order.user?.fullName || "—"}</TableCell>
                        <TableCell>{order.user?.employeeId || "—"}</TableCell>
                        <TableCell>{mealTypeTranslation[order.mealType] || order.mealType}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Calendar className="w-4 h-4 text-gray-500" />
                            {format(new Date(order.date), "dd.MM.yyyy")}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge 
                            className={statusColors[order.status] || "bg-gray-100 text-gray-800"}
                            data-testid={`status-${order.id}`}
                          >
                            {statusTranslation[order.status] || order.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-12">
                <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500 text-lg">
                  Нет заказов для отображения
                </p>
                <p className="text-gray-400 text-sm mt-2">
                  Попробуйте изменить фильтры или проверьте позже
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
