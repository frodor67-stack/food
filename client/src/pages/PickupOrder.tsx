import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { QrCode, Calendar, MapPin, Loader2 } from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/context/AuthContext";
import { useQuery } from "@tanstack/react-query";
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

export const PickupOrder = (): JSX.Element => {
  const { user, logout } = useAuth();
  const [orderDate, setOrderDate] = React.useState<string>("");
  const [pickupLocation, setPickupLocation] = React.useState<string>("");
  const [showQR, setShowQR] = React.useState(false);
  const [qrCodeUrl, setQrCodeUrl] = React.useState<string>("");

  // Загружаем заказы пользователя
  const { data: orders = [] } = useQuery<Order[]>({
    queryKey: [`/api/orders/${user?.id}`],
    enabled: !!user?.id,
  });

  // Находим заказ по дате и месту получения
  const matchingOrder = React.useMemo(() => {
    if (!orderDate || !pickupLocation) return null;
    return orders.find(
      order => order.date === orderDate && order.location === pickupLocation
    );
  }, [orders, orderDate, pickupLocation]);

  // Генерируем QR код когда есть matching order и QR активирован
  React.useEffect(() => {
    if (showQR && matchingOrder) {
      // Данные для QR кода в стандартном формате
      const qrData = JSON.stringify({
        orderId: matchingOrder.id,
        userId: matchingOrder.userId,
        date: matchingOrder.date,
        location: matchingOrder.location,
        mealType: matchingOrder.mealType
      });
      
      // Генерируем QR код по международному стандарту ISO/IEC 18004
      QRCode.toDataURL(qrData, {
        errorCorrectionLevel: 'H',  // Высокий уровень коррекции ошибок (30%)
        type: 'image/png',
        width: 512,  // Большой размер для четкости
        margin: 4,   // Стандартный margin (quiet zone)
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
  }, [showQR, matchingOrder]);

  const handleActivateQR = () => {
    if (orderDate && pickupLocation && matchingOrder) {
      setShowQR(true);
    }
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
              <Link href="/my-orders" className="text-gray-600 font-medium [font-family:'Inter',sans-serif] hover:text-gray-900 pb-4">
                Мои заказы
              </Link>
              <Link href="/pickup" className="text-red-600 font-medium [font-family:'Inter',sans-serif] border-b-2 border-red-600 pb-4">
                Получение заказа
              </Link>
            </nav>

            <div className="flex items-center space-x-2 sm:space-x-3">
              <div className="w-7 h-7 sm:w-8 sm:h-8 bg-gray-300 rounded-full flex items-center justify-center text-xs font-medium text-gray-600">
                {user?.username?.slice(0, 2).toUpperCase()}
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
            <Link href="/my-orders" className="text-gray-600 text-sm font-medium [font-family:'Inter',sans-serif] hover:text-gray-900 pb-2 whitespace-nowrap">
              Мои заказы
            </Link>
            <Link href="/pickup" className="text-red-600 text-sm font-medium [font-family:'Inter',sans-serif] border-b-2 border-red-600 pb-2 whitespace-nowrap">
              Получение заказа
            </Link>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-12">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 [font-family:'Inter',sans-serif] mb-2">
            Получение заказа
          </h1>
          <p className="text-sm sm:text-base text-gray-600 [font-family:'Inter',sans-serif]">
            Покажите ваш QR-код сотруднику для получения заказа
          </p>
        </div>

        <div className="space-y-5 sm:space-y-6">
          {/* Employee QR Code */}
          {user?.qrCode && (
            <Card className="border border-gray-200 bg-white">
              <CardContent className="p-4 sm:p-6">
                <div className="text-center">
                  <h3 className="text-base sm:text-lg font-semibold text-gray-900 [font-family:'Inter',sans-serif] mb-4">
                    Ваш QR-код
                  </h3>
                  <div className="w-48 h-48 sm:w-64 sm:h-64 mx-auto bg-white rounded-xl flex items-center justify-center p-4">
                    <img 
                      src={user.qrCode} 
                      alt="Employee QR Code" 
                      className="w-full h-full object-contain"
                      data-testid="img-employee-qr"
                    />
                  </div>
                  <div className="mt-4 space-y-2 text-sm [font-family:'Inter',sans-serif]">
                    <p className="text-gray-900 font-medium">{user.fullName}</p>
                    <p className="text-gray-600">Табельный номер: {user.employeeId}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
          {/* Order Date */}
          <Card className="border border-gray-200">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center space-x-2 mb-3 sm:mb-4">
                <Calendar className="w-4 h-4 sm:w-5 sm:h-5 text-red-600" />
                <Label className="text-sm sm:text-base font-medium text-gray-900 [font-family:'Inter',sans-serif]">
                  Дата заказа
                </Label>
              </div>
              <Input
                type="date"
                placeholder="mm/dd/yyyy"
                value={orderDate}
                onChange={(e) => setOrderDate(e.target.value)}
                className="w-full h-11 sm:h-12 text-sm sm:text-base [font-family:'Inter',sans-serif]"
              />
            </CardContent>
          </Card>

          {/* Pickup Location */}
          <Card className="border border-gray-200">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center space-x-2 mb-3 sm:mb-4">
                <MapPin className="w-4 h-4 sm:w-5 sm:h-5 text-red-600" />
                <Label className="text-sm sm:text-base font-medium text-gray-900 [font-family:'Inter',sans-serif]">
                  Место получения
                </Label>
              </div>
              <Input
                placeholder="Выберите место получения"
                value={pickupLocation}
                onChange={(e) => setPickupLocation(e.target.value)}
                className="w-full h-11 sm:h-12 text-sm sm:text-base [font-family:'Inter',sans-serif]"
              />
            </CardContent>
          </Card>

          {/* QR Code Section */}
          <Card className="border border-gray-200 bg-gray-50">
            <CardContent className="p-6 sm:p-8">
              <div className="text-center">
                {!showQR ? (
                  <div className="space-y-4 sm:space-y-6">
                    <div className="w-24 h-24 sm:w-32 sm:h-32 mx-auto bg-gray-200 rounded-xl flex items-center justify-center">
                      <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
                        <div className="w-3 h-3 sm:w-4 sm:h-4 bg-gray-400 rounded-sm"></div>
                        <div className="w-3 h-3 sm:w-4 sm:h-4 bg-gray-400 rounded-sm"></div>
                        <div className="w-3 h-3 sm:w-4 sm:h-4 bg-gray-400 rounded-sm"></div>
                        <div className="w-3 h-3 sm:w-4 sm:h-4 bg-gray-400 rounded-sm"></div>
                      </div>
                    </div>
                    <div>
                      <p className="text-sm sm:text-base text-gray-600 [font-family:'Inter',sans-serif] mb-4 sm:mb-6">
                        Заполните все поля выше<br />
                        для активации сканера
                      </p>
                      <Button
                        onClick={handleActivateQR}
                        disabled={!orderDate || !pickupLocation || !matchingOrder}
                        className="bg-gray-500 hover:bg-gray-600 text-white px-6 sm:px-8 py-2.5 sm:py-3 rounded-lg text-sm sm:text-base [font-family:'Inter',sans-serif] disabled:opacity-50"
                      >
                        <QrCode className="w-4 h-4 sm:w-5 sm:h-5 mr-2" />
                        Активировать сканер QR-кода
                      </Button>
                      {orderDate && pickupLocation && !matchingOrder && (
                        <p className="text-red-600 text-xs sm:text-sm mt-2 [font-family:'Inter',sans-serif]">
                          Заказ не найден для выбранной даты и места
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4 sm:space-y-6">
                    <div className="w-64 h-64 sm:w-80 sm:h-80 mx-auto bg-white rounded-xl flex items-center justify-center p-4 sm:p-6">
                      {qrCodeUrl ? (
                        <img 
                          src={qrCodeUrl} 
                          alt="QR Code" 
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <Loader2 className="w-8 h-8 animate-spin text-red-600" />
                      )}
                    </div>
                    <div>
                      <h3 className="text-base sm:text-lg font-semibold text-gray-900 [font-family:'Inter',sans-serif] mb-2">
                        QR-код активирован
                      </h3>
                      <p className="text-sm sm:text-base text-gray-600 [font-family:'Inter',sans-serif] mb-4 sm:mb-6">
                        Покажите этот QR-код сотруднику для получения заказа
                      </p>
                      <div className="space-y-2 sm:space-y-3 text-xs sm:text-sm [font-family:'Inter',sans-serif]">
                        <div className="flex justify-between">
                          <span className="text-gray-600">Номер заказа:</span>
                          <span className="text-gray-900 font-bold text-base sm:text-lg">#{matchingOrder?.id}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Дата:</span>
                          <span className="text-gray-900">{orderDate}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Место получения:</span>
                          <span className="text-gray-900 text-right">{pickupLocation}</span>
                        </div>
                        <div className="mt-3 sm:mt-4 p-2.5 sm:p-3 bg-red-50 rounded-lg">
                          <p className="text-xs text-red-600">
                            QR код содержит: {matchingOrder?.id}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {showQR && (
            <div className="text-center">
              <Button
                variant="outline"
                onClick={() => setShowQR(false)}
                className="px-5 sm:px-6 py-2.5 sm:py-3 text-sm sm:text-base [font-family:'Inter',sans-serif]"
              >
                Деактивировать QR-код
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};