import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Search, Package, CheckCircle, User, Calendar, ArrowLeft } from "lucide-react";
import { format } from "date-fns";
import { ru } from "date-fns/locale";

const mealTypeTranslation: Record<string, string> = {
  breakfast: "Завтрак",
  lunch: "Обед",
  dinner: "Ужин",
  night: "Ночной обед"
};

interface Employee {
  fullName: string;
  employeeId: string;
  qrCode?: string;
}

interface Order {
  id: number;
  userId: number;
  mealType: string;
  location: string;
  date: string;
  status: string;
}

export default function OperatorIssue() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [employeeId, setEmployeeId] = useState("");
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);

  // Если пользователь не оператор, перенаправляем
  if (!user || user.role !== "operator") {
    setLocation("/operator/login");
    return null;
  }

  const searchMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/operator/employee-orders/${id}?location=${encodeURIComponent(user.pickupLocation || '')}`);
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Ошибка поиска сотрудника");
      }
      return response.json();
    },
    onSuccess: (data) => {
      setEmployee(data.employee);
      setOrders(data.orders);
      if (data.orders.length === 0) {
        toast({
          title: "Нет заказов",
          description: `У сотрудника ${data.employee.fullName} нет активных заказов для выдачи`,
        });
      }
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка поиска",
        description: error.message,
        variant: "destructive",
      });
      setEmployee(null);
      setOrders([]);
    },
  });

  const issueMutation = useMutation({
    mutationFn: async (orderId: number) => {
      return await apiRequest(`/api/operator/issue-order/${orderId}`, "POST");
    },
    onSuccess: (data, orderId) => {
      toast({
        title: "Заказ выдан",
        description: `Заказ #${orderId} успешно выдан`,
      });
      // Обновляем список заказов
      setOrders(orders.filter(order => order.id !== orderId));
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка выдачи",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (employeeId.trim()) {
      searchMutation.mutate(employeeId.trim());
    }
  };

  const handleIssue = (orderId: number) => {
    issueMutation.mutate(orderId);
  };

  const handleReset = () => {
    setEmployeeId("");
    setEmployee(null);
    setOrders([]);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center gap-4">
            <Button
              onClick={() => setLocation("/operator/orders")}
              variant="outline"
              className="text-gray-700 border-gray-300"
              data-testid="button-back"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Назад к списку
            </Button>
            <div className="flex-1">
              <h1 className="text-2xl font-bold text-gray-900">Выдача заказов</h1>
              <p className="text-sm text-gray-600 mt-1">
                Точка выдачи: {user.pickupLocation}
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Search Form */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-lg font-semibold flex items-center gap-2">
              <Search className="w-5 h-5" />
              Поиск сотрудника
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSearch} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="employeeId">
                  Табельный номер сотрудника
                </Label>
                <div className="flex gap-2">
                  <Input
                    id="employeeId"
                    type="text"
                    placeholder="Введите табельный номер"
                    value={employeeId}
                    onChange={(e) => setEmployeeId(e.target.value)}
                    className="flex-1 h-11"
                    data-testid="input-employee-id"
                  />
                  <Button
                    type="submit"
                    disabled={!employeeId.trim() || searchMutation.isPending}
                    className="bg-red-600 hover:bg-red-700 text-white"
                    data-testid="button-search"
                  >
                    {searchMutation.isPending ? "Поиск..." : "Найти"}
                  </Button>
                </div>
              </div>
              <p className="text-sm text-gray-500">
                Или отсканируйте QR код сотрудника для автоматического поиска
              </p>
            </form>
          </CardContent>
        </Card>

        {/* Employee Info */}
        {employee && (
          <Card className="mb-6 border-blue-200 bg-blue-50">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center">
                  <User className="w-6 h-6 text-white" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900">{employee.fullName}</h3>
                  <p className="text-sm text-gray-600">Табельный №: {employee.employeeId}</p>
                </div>
                <Button
                  onClick={handleReset}
                  variant="outline"
                  size="sm"
                  data-testid="button-reset"
                >
                  Новый поиск
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Orders List */}
        {orders.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-semibold flex items-center gap-2">
                <Package className="w-5 h-5" />
                Заказы к выдаче ({orders.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="flex items-center justify-between p-4 bg-white border border-gray-200 rounded-lg hover:border-gray-300 transition-colors"
                    data-testid={`order-card-${order.id}`}
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold text-gray-900">
                          Заказ #{order.id}
                        </span>
                        <Badge className="bg-blue-100 text-blue-800">
                          {mealTypeTranslation[order.mealType] || order.mealType}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-1 text-sm text-gray-600">
                        <Calendar className="w-4 h-4" />
                        {format(new Date(order.date), "d MMMM yyyy", { locale: ru })}
                      </div>
                    </div>
                    <Button
                      onClick={() => handleIssue(order.id)}
                      disabled={issueMutation.isPending}
                      className="bg-green-600 hover:bg-green-700 text-white"
                      data-testid={`button-issue-${order.id}`}
                    >
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Выдать
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Empty State */}
        {employee && orders.length === 0 && (
          <Card>
            <CardContent className="pt-12 pb-12 text-center">
              <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 text-lg">
                У этого сотрудника нет активных заказов для выдачи
              </p>
              <p className="text-gray-400 text-sm mt-2">
                Попробуйте найти другого сотрудника
              </p>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
