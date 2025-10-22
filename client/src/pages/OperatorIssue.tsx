import { useState, useEffect, useRef } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Search, Package, CheckCircle, User, Calendar, ArrowLeft, Camera, ScanLine } from "lucide-react";
import { format } from "date-fns";
import { ru } from "date-fns/locale";
import { Html5QrcodeScanner, Html5QrcodeScanType } from "html5-qrcode";
import type { PickupLocation } from "@shared/schema";

const mealTypeTranslation: Record<string, string> = {
  breakfast: "Завтрак",
  lunch: "Обед",
  dinner: "Ужин",
  night: "Ночной обед"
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

interface Employee {
  fullName: string;
  employeeId: string;
  qrCode?: string;
}

interface Order {
  id: number;
  userId: number;
  mealType: string;
  pickupLocationId: number;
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
  const [selectedPickupLocationId, setSelectedPickupLocationId] = useState<string>("");
  const [isScanning, setIsScanning] = useState(false);
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);
  
  const currentMealInfo = getCurrentMealTypeInfo();

  // Если пользователь не оператор, перенаправляем
  if (!user || user.role !== "operator") {
    setLocation("/operator/login");
    return null;
  }

  // Получаем места выдачи для организации
  const { data: pickupLocations = [] } = useQuery<PickupLocation[]>({
    queryKey: ['/api/pickup-locations', { organizationId: user.organizationId }],
    queryFn: async () => {
      const response = await fetch(`/api/pickup-locations?organizationId=${user.organizationId}`);
      if (!response.ok) throw new Error("Failed to fetch pickup locations");
      return response.json();
    },
    enabled: !!user.organizationId,
  });

  // Устанавливаем начальное место выдачи
  useEffect(() => {
    if (user.pickupLocationId && !selectedPickupLocationId && pickupLocations.length > 0) {
      setSelectedPickupLocationId(user.pickupLocationId.toString());
    }
  }, [user.pickupLocationId, selectedPickupLocationId, pickupLocations]);

  // Инициализация сканера после монтирования контейнера
  useEffect(() => {
    if (!isScanning) return;

    // Очищаем предыдущий сканер если есть
    if (scannerRef.current) {
      scannerRef.current.clear();
      scannerRef.current = null;
    }

    const initScanner = async () => {
      try {
        const scanner = new Html5QrcodeScanner(
          "qr-reader",
          { 
            fps: 10,
            qrbox: { width: 250, height: 250 },
            supportedScanTypes: [Html5QrcodeScanType.SCAN_TYPE_CAMERA],
          },
          false
        );

        scanner.render(
          (decodedText) => {
            // QR-код успешно отсканирован - сначала останавливаем сканер
            scanner.clear();
            scannerRef.current = null;
            
            try {
              // Пробуем распарсить JSON из QR-кода
              const qrData = JSON.parse(decodedText);
              if (qrData.employeeId) {
                setEmployeeId(qrData.employeeId);
                searchMutation.mutate(qrData.employeeId);
                setIsScanning(false);
              }
            } catch {
              // Если не JSON, используем как табельный номер
              setEmployeeId(decodedText);
              searchMutation.mutate(decodedText);
              setIsScanning(false);
            }
          },
          (errorMessage) => {
            // Игнорируем ошибки сканирования (они постоянные)
          }
        );

        scannerRef.current = scanner;
      } catch (err: any) {
        toast({
          title: "Ошибка сканера",
          description: err.message || "Не удалось запустить сканер",
          variant: "destructive",
        });
        setIsScanning(false);
      }
    };

    initScanner();
  }, [isScanning]);

  // Очистка сканера при размонтировании или отключении
  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear();
        scannerRef.current = null;
      }
    };
  }, []);

  const startScanning = () => {
    if (!selectedPickupLocationId) {
      toast({
        title: "Выберите место выдачи",
        description: "Необходимо выбрать место выдачи перед сканированием",
        variant: "destructive",
      });
      return;
    }

    setIsScanning(true);
  };

  const stopScanning = () => {
    if (scannerRef.current) {
      scannerRef.current.clear();
      scannerRef.current = null;
    }
    setIsScanning(false);
  };

  const searchMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/operator/employee-orders/${id}?pickupLocationId=${selectedPickupLocationId}`);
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
    if (!selectedPickupLocationId) {
      toast({
        title: "Выберите место выдачи",
        description: "Необходимо выбрать место выдачи перед поиском",
        variant: "destructive",
      });
      return;
    }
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

  const activePickupLocations = pickupLocations.filter(loc => loc.active);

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
                {user.fullName}
              </p>
            </div>
            <Button
              onClick={() => setLocation("/operator/profile")}
              variant="outline"
              className="text-gray-700 border-gray-300"
              data-testid="button-profile"
            >
              <User className="w-4 h-4 mr-2" />
              Профиль
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Location Selector */}
        <Card className="mb-6 border-red-200 bg-red-50">
          <CardHeader>
            <CardTitle className="text-lg font-semibold flex items-center gap-2">
              <Package className="w-5 h-5" />
              Место выдачи
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Label htmlFor="location">Выберите точку выдачи</Label>
              <Select 
                value={selectedPickupLocationId} 
                onValueChange={setSelectedPickupLocationId}
              >
                <SelectTrigger 
                  id="location" 
                  className="h-11 bg-white"
                  data-testid="select-pickup-location"
                >
                  <SelectValue placeholder="Выберите место выдачи" />
                </SelectTrigger>
                <SelectContent>
                  {activePickupLocations.map((location) => (
                    <SelectItem key={location.id} value={location.id.toString()}>
                      {location.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {!selectedPickupLocationId && (
                <p className="text-sm text-red-600 mt-1">
                  Выберите место выдачи для начала работы
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Current Meal Period Indicator */}
        <Card className="mb-6 border-blue-200 bg-blue-50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-sm">
              <Calendar className="w-5 h-5 text-blue-600" />
              <span className="font-medium text-blue-900">Текущий период выдачи:</span>
              <span className="text-blue-700 font-semibold">{currentMealInfo.label}</span>
              <span className="text-blue-600">({currentMealInfo.timeRange})</span>
              <span className="text-blue-600 ml-2">• {format(new Date(), "d MMMM yyyy", { locale: ru })}</span>
            </div>
          </CardContent>
        </Card>

        {/* QR Scanner */}
        <Card className="mb-6 border-blue-200 bg-blue-50">
          <CardHeader>
            <CardTitle className="text-lg font-semibold flex items-center gap-2">
              <ScanLine className="w-5 h-5" />
              Сканер QR-кодов
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {!isScanning ? (
                <Button
                  onClick={startScanning}
                  disabled={!selectedPickupLocationId}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white h-12"
                  data-testid="button-start-scanner"
                >
                  <Camera className="w-5 h-5 mr-2" />
                  Включить сканер QR-кодов
                </Button>
              ) : (
                <div className="space-y-3">
                  <div 
                    id="qr-reader" 
                    className="w-full rounded-lg overflow-hidden"
                  />
                  <Button
                    onClick={stopScanning}
                    variant="outline"
                    className="w-full border-blue-600 text-blue-600 hover:bg-blue-50"
                    data-testid="button-stop-scanner"
                  >
                    Отключить сканер
                  </Button>
                </div>
              )}
              <p className="text-sm text-gray-600 text-center">
                Наведите камеру на QR-код сотрудника для автоматического поиска
              </p>
            </div>
          </CardContent>
        </Card>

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
                    disabled={!employeeId.trim() || !selectedPickupLocationId || searchMutation.isPending}
                    className="bg-red-600 hover:bg-red-700 text-white"
                    data-testid="button-search"
                  >
                    {searchMutation.isPending ? "Поиск..." : "Найти"}
                  </Button>
                </div>
              </div>
              <p className="text-sm text-gray-500">
                Введите табельный номер вручную или используйте сканер QR-кода
              </p>
            </form>
          </CardContent>
        </Card>

        {/* Employee Info */}
        {employee && (
          <Card className="mb-6 border-green-200 bg-green-50">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-green-600 rounded-full flex items-center justify-center">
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
