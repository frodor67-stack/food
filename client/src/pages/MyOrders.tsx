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
import { getInitials } from "@/lib/utils";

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
  confirmed: "Подтвержден",
  picked_up: "Выдан"
};

const statusColors: Record<string, string> = {
  confirmed: "bg-red-100 text-red-700",
  picked_up: "bg-green-100 text-green-700"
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
                Создать заказ
              </Link>
              <Link href="/my-orders" className="text-red-600 font-medium [font-family:'Inter',sans-serif] border-b-2 border-red-600 pb-4">
                Мои заказы
              </Link>
              <Link href="/pickup" className="text-gray-600 font-medium [font-family:'Inter',sans-serif] hover:text-gray-900 pb-4">
                Получение заказа
              </Link>
              <Link href="/user/profile" className="text-gray-600 font-medium [font-family:'Inter',sans-serif] hover:text-gray-900 pb-4">
                Профиль
              </Link>
            </nav>

            <div className="flex items-center space-x-2 sm:space-x-3">
              <div className="w-7 h-7 sm:w-8 sm:h-8 bg-gray-300 rounded-full flex items-center justify-center text-xs font-medium text-gray-600">
                {getInitials(user?.fullName)}
              </div>
              <Button variant="ghost" size="sm" onClick={logout} className="text-sm">
                Выйти
              </Button>
            </div>
          </div>
          
          {/* Mobile Navigation */}
          <nav className="md:hidden flex overflow-x-auto pb-3 pt-1 space-x-4 -mx-4 px-4">
            <Link href="/create-order" className="text-gray-600 text-sm font-medium [font-family:'Inter',sans-serif] hover:text-gray-900 pb-2 whitespace-nowrap">
              Создать заказ
            </Link>
            <Link href="/my-orders" className="text-red-600 text-sm font-medium [font-family:'Inter',sans-serif] border-b-2 border-red-600 pb-2 whitespace-nowrap">
              Мои заказы
            </Link>
            <Link href="/pickup" className="text-gray-600 text-sm font-medium [font-family:'Inter',sans-serif] hover:text-gray-900 pb-2 whitespace-nowrap">
              Получение заказа
            </Link>
            <Link href="/user/profile" className="text-gray-600 text-sm font-medium [font-family:'Inter',sans-serif] hover:text-gray-900 pb-2 whitespace-nowrap">
              Профиль
            </Link>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-12">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 [font-family:'Inter',sans-serif] mb-2">
            Мои заказы
          </h1>
          <p className="text-sm sm:text-base text-gray-600 [font-family:'Inter',sans-serif]">
            История ваших заказов
          </p>
        </div>

        {/* Orders List */}
        <Card className="border border-gray-200">
          <CardContent className="p-4 sm:p-6">
            <h3 className="text-base sm:text-lg font-semibold text-gray-900 [font-family:'Inter',sans-serif] mb-4 sm:mb-6">
              Заказы
            </h3>
            
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-red-600" />
              </div>
            ) : orders.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-sm sm:text-base text-gray-500 [font-family:'Inter',sans-serif]">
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
                {/* Desktop Table Header */}
                <div className="hidden md:grid grid-cols-6 gap-4 pb-4 border-b border-gray-200">
                  <div className="text-sm font-medium text-gray-600 [font-family:'Inter',sans-serif]">ID</div>
                  <div className="text-sm font-medium text-gray-600 [font-family:'Inter',sans-serif]">Тип</div>
                  <div className="text-sm font-medium text-gray-600 [font-family:'Inter',sans-serif]">Место</div>
                  <div className="text-sm font-medium text-gray-600 [font-family:'Inter',sans-serif]">Дата</div>
                  <div className="text-sm font-medium text-gray-600 [font-family:'Inter',sans-serif]">Статус</div>
                  <div className="text-sm font-medium text-gray-600 [font-family:'Inter',sans-serif]">Действие</div>
                </div>

                {/* Desktop Table Rows */}
                <div className="hidden md:block space-y-4 pt-4">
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

                {/* Mobile Card View */}
                <div className="md:hidden space-y-3 pt-2">
                  {orders.map((order) => (
                    <div key={order.id} className="p-4 bg-gray-50 rounded-lg space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-gray-900 [font-family:'Inter',sans-serif]">
                          Заказ #{order.id}
                        </span>
                        <Badge className={`${statusColors[order.status] || 'bg-gray-100 text-gray-700'} border-0 font-medium text-xs [font-family:'Inter',sans-serif]`}>
                          {statusNames[order.status] || order.status}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div>
                          <span className="text-gray-600 [font-family:'Inter',sans-serif]">Тип:</span>
                          <span className="ml-1 text-gray-900 [font-family:'Inter',sans-serif]">
                            {mealTypeNames[order.mealType] || order.mealType}
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-600 [font-family:'Inter',sans-serif]">Дата:</span>
                          <span className="ml-1 text-gray-900 [font-family:'Inter',sans-serif]">
                            {format(new Date(order.date), 'dd.MM.yyyy', { locale: ru })}
                          </span>
                        </div>
                      </div>
                      <div className="text-sm">
                        <span className="text-gray-600 [font-family:'Inter',sans-serif]">Место:</span>
                        <span className="ml-1 text-gray-900 [font-family:'Inter',sans-serif]">
                          {order.location}
                        </span>
                      </div>
                      <Button 
                        size="sm" 
                        variant="outline"
                        className="w-full [font-family:'Inter',sans-serif]"
                        data-testid={`button-pickup-${order.id}`}
                        onClick={() => handlePickupOrder(order)}
                      >
                        Получить {mealTypeNames[order.mealType] || order.mealType}
                      </Button>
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
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl sm:text-2xl font-bold [font-family:'Inter',sans-serif]">
              Получение заказа
            </DialogTitle>
          </DialogHeader>
          
          {selectedOrder && (
            <div className="space-y-4 sm:space-y-6">
              {/* Информация о заказе */}
              <div className="grid grid-cols-2 gap-3 sm:gap-4 p-3 sm:p-4 bg-gray-50 rounded-lg">
                <div>
                  <p className="text-xs sm:text-sm text-gray-600 [font-family:'Inter',sans-serif] mb-1">
                    Номер заказа
                  </p>
                  <p className="text-base sm:text-lg font-semibold text-gray-900 [font-family:'Inter',sans-serif]">
                    #{selectedOrder.id}
                  </p>
                </div>
                <div>
                  <p className="text-xs sm:text-sm text-gray-600 [font-family:'Inter',sans-serif] mb-1">
                    Тип заказа
                  </p>
                  <p className="text-base sm:text-lg font-semibold text-gray-900 [font-family:'Inter',sans-serif]">
                    {mealTypeNames[selectedOrder.mealType] || selectedOrder.mealType}
                  </p>
                </div>
                <div>
                  <p className="text-xs sm:text-sm text-gray-600 [font-family:'Inter',sans-serif] mb-1">
                    Место получения
                  </p>
                  <p className="text-base sm:text-lg font-semibold text-gray-900 [font-family:'Inter',sans-serif]">
                    {selectedOrder.location}
                  </p>
                </div>
                <div>
                  <p className="text-xs sm:text-sm text-gray-600 [font-family:'Inter',sans-serif] mb-1">
                    Дата
                  </p>
                  <p className="text-base sm:text-lg font-semibold text-gray-900 [font-family:'Inter',sans-serif]">
                    {format(new Date(selectedOrder.date), 'dd.MM.yyyy', { locale: ru })}
                  </p>
                </div>
              </div>

              {/* QR код */}
              <div className="flex flex-col items-center space-y-3 sm:space-y-4">
                <h3 className="text-base sm:text-lg font-semibold text-gray-900 [font-family:'Inter',sans-serif]">
                  QR-код для получения заказа
                </h3>
                
                {qrCodeUrl ? (
                  <div className="p-3 sm:p-4 bg-white border-2 border-gray-200 rounded-lg">
                    <img 
                      src={qrCodeUrl} 
                      alt="QR код заказа" 
                      className="w-48 h-48 sm:w-64 sm:h-64"
                    />
                  </div>
                ) : (
                  <div className="flex items-center justify-center w-48 h-48 sm:w-64 sm:h-64 bg-gray-100 rounded-lg">
                    <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
                  </div>
                )}

                {/* Информация в QR коде */}
                <div className="w-full p-3 sm:p-4 bg-red-50 rounded-lg">
                  <p className="text-xs sm:text-sm font-semibold text-red-900 [font-family:'Inter',sans-serif] mb-2">
                    QR-код содержит:
                  </p>
                  <div className="space-y-1 text-xs sm:text-sm text-red-700 [font-family:'Inter',sans-serif]">
                    <p>• ФИО: {user?.fullName}</p>
                    <p>• Табельный номер: {user?.employeeId}</p>
                    <p>• Организация: {organization?.name}</p>
                    <p>• Номер заказа: #{selectedOrder.id}</p>
                    <p>• Тип заказа: {mealTypeNames[selectedOrder.mealType] || selectedOrder.mealType}</p>
                    <p>• Дата: {format(new Date(selectedOrder.date), 'dd.MM.yyyy', { locale: ru })}</p>
                    <p>• Место получения: {selectedOrder.location}</p>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-gray-600 [font-family:'Inter',sans-serif] text-center px-4">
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
