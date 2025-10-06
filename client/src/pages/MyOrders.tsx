import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Loader2 } from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/context/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { ru } from "date-fns/locale";
import QRCode from "qrcode";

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

interface Organization {
  id: number;
  name: string;
  code: string;
  locations?: string[];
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
  const [selectedOrder, setSelectedOrder] = React.useState<Order | null>(null);
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [qrCodeUrl, setQrCodeUrl] = React.useState<string>("");
  
  const { data: orders = [], isLoading } = useQuery<Order[]>({
    queryKey: [`/api/orders/${user?.id}`],
    enabled: !!user?.id,
  });

  const { data: organization } = useQuery<Organization>({
    queryKey: [`/api/organizations/${user?.organizationId}`],
    enabled: !!user?.organizationId,
  });

  // Генерация QR кода при выборе заказа
  React.useEffect(() => {
    if (selectedOrder && user && organization) {
      const qrData = JSON.stringify({
        fullName: user.fullName,
        employeeId: user.employeeId,
        organization: organization.name,
        orderId: selectedOrder.id,
        mealType: mealTypeNames[selectedOrder.mealType] || selectedOrder.mealType,
        date: selectedOrder.date,
        location: selectedOrder.location
      });

      QRCode.toDataURL(qrData, {
        errorCorrectionLevel: 'H',
        type: 'image/png',
        width: 512,
        margin: 4,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        }
      }).then(url => {
        setQrCodeUrl(url);
      }).catch(err => {
        console.error('QR Code generation error:', err);
      });
    }
  }, [selectedOrder, user, organization]);

  const handlePickupOrder = (order: Order) => {
    setSelectedOrder(order);
    setIsDialogOpen(true);
  };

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
                          onClick={() => handlePickupOrder(order)}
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

      {/* Модальное окно для получения заказа */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold [font-family:'Inter',sans-serif]">
              Получение заказа
            </DialogTitle>
          </DialogHeader>
          
          {selectedOrder && (
            <div className="space-y-6">
              {/* Информация о заказе */}
              <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg">
                <div>
                  <p className="text-sm text-gray-600 [font-family:'Inter',sans-serif] mb-1">
                    Номер заказа
                  </p>
                  <p className="text-lg font-semibold text-gray-900 [font-family:'Inter',sans-serif]">
                    #{selectedOrder.id}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 [font-family:'Inter',sans-serif] mb-1">
                    Тип заказа
                  </p>
                  <p className="text-lg font-semibold text-gray-900 [font-family:'Inter',sans-serif]">
                    {mealTypeNames[selectedOrder.mealType] || selectedOrder.mealType}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 [font-family:'Inter',sans-serif] mb-1">
                    Место получения
                  </p>
                  <p className="text-lg font-semibold text-gray-900 [font-family:'Inter',sans-serif]">
                    {selectedOrder.location}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 [font-family:'Inter',sans-serif] mb-1">
                    Дата
                  </p>
                  <p className="text-lg font-semibold text-gray-900 [font-family:'Inter',sans-serif]">
                    {format(new Date(selectedOrder.date), 'dd.MM.yyyy', { locale: ru })}
                  </p>
                </div>
              </div>

              {/* QR код */}
              <div className="flex flex-col items-center space-y-4">
                <h3 className="text-lg font-semibold text-gray-900 [font-family:'Inter',sans-serif]">
                  QR-код для получения заказа
                </h3>
                
                {qrCodeUrl ? (
                  <div className="p-4 bg-white border-2 border-gray-200 rounded-lg">
                    <img 
                      src={qrCodeUrl} 
                      alt="QR код заказа" 
                      className="w-64 h-64"
                    />
                  </div>
                ) : (
                  <div className="flex items-center justify-center w-64 h-64 bg-gray-100 rounded-lg">
                    <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
                  </div>
                )}

                {/* Информация в QR коде */}
                <div className="w-full p-4 bg-blue-50 rounded-lg">
                  <p className="text-sm font-semibold text-blue-900 [font-family:'Inter',sans-serif] mb-2">
                    QR-код содержит:
                  </p>
                  <div className="space-y-1 text-sm text-blue-700 [font-family:'Inter',sans-serif]">
                    <p>• ФИО: {user?.fullName}</p>
                    <p>• Табельный номер: {user?.employeeId}</p>
                    <p>• Организация: {organization?.name}</p>
                    <p>• Номер заказа: #{selectedOrder.id}</p>
                    <p>• Тип заказа: {mealTypeNames[selectedOrder.mealType] || selectedOrder.mealType}</p>
                    <p>• Дата: {format(new Date(selectedOrder.date), 'dd.MM.yyyy', { locale: ru })}</p>
                    <p>• Место получения: {selectedOrder.location}</p>
                  </div>
                </div>

                <p className="text-sm text-gray-600 [font-family:'Inter',sans-serif] text-center">
                  Покажите этот QR-код сотруднику для получения заказа
                </p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
