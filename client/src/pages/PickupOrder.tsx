import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { QrCode, Calendar, MapPin } from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/context/AuthContext";

export const PickupOrder = (): JSX.Element => {
  const { user, logout } = useAuth();
  const [orderDate, setOrderDate] = React.useState<string>("");
  const [pickupLocation, setPickupLocation] = React.useState<string>("");
  const [showQR, setShowQR] = React.useState(false);

  const handleActivateQR = () => {
    if (orderDate && pickupLocation) {
      setShowQR(true);
    }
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
              <Link href="/my-orders" className="text-gray-600 font-medium [font-family:'Inter',sans-serif] hover:text-gray-900 pb-4">
                Мои заказы
              </Link>
              <Link href="/pickup" className="text-blue-600 font-medium [font-family:'Inter',sans-serif] border-b-2 border-blue-600 pb-4">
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
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 [font-family:'Inter',sans-serif] mb-2">
            Получение заказа
          </h1>
          <p className="text-gray-600 [font-family:'Inter',sans-serif]">
            Заполните все поля для активации сканера QR-кода
          </p>
        </div>

        <div className="space-y-6">
          {/* Order Date */}
          <Card className="border border-gray-200">
            <CardContent className="p-6">
              <div className="flex items-center space-x-2 mb-4">
                <Calendar className="w-5 h-5 text-blue-600" />
                <Label className="text-base font-medium text-gray-900 [font-family:'Inter',sans-serif]">
                  Дата заказа
                </Label>
              </div>
              <Input
                type="date"
                placeholder="mm/dd/yyyy"
                value={orderDate}
                onChange={(e) => setOrderDate(e.target.value)}
                className="w-full h-12 text-base [font-family:'Inter',sans-serif]"
              />
            </CardContent>
          </Card>

          {/* Pickup Location */}
          <Card className="border border-gray-200">
            <CardContent className="p-6">
              <div className="flex items-center space-x-2 mb-4">
                <MapPin className="w-5 h-5 text-blue-600" />
                <Label className="text-base font-medium text-gray-900 [font-family:'Inter',sans-serif]">
                  Место получения
                </Label>
              </div>
              <Input
                placeholder="Выберите место получения"
                value={pickupLocation}
                onChange={(e) => setPickupLocation(e.target.value)}
                className="w-full h-12 text-base [font-family:'Inter',sans-serif]"
              />
            </CardContent>
          </Card>

          {/* QR Code Section */}
          <Card className="border border-gray-200 bg-gray-50">
            <CardContent className="p-8">
              <div className="text-center">
                {!showQR ? (
                  <div className="space-y-6">
                    <div className="w-32 h-32 mx-auto bg-gray-200 rounded-xl flex items-center justify-center">
                      <div className="grid grid-cols-2 gap-2">
                        <div className="w-4 h-4 bg-gray-400 rounded-sm"></div>
                        <div className="w-4 h-4 bg-gray-400 rounded-sm"></div>
                        <div className="w-4 h-4 bg-gray-400 rounded-sm"></div>
                        <div className="w-4 h-4 bg-gray-400 rounded-sm"></div>
                      </div>
                    </div>
                    <div>
                      <p className="text-gray-600 [font-family:'Inter',sans-serif] mb-6">
                        Заполните все поля выше<br />
                        для активации сканера
                      </p>
                      <Button
                        onClick={handleActivateQR}
                        disabled={!orderDate || !pickupLocation}
                        className="bg-gray-500 hover:bg-gray-600 text-white px-8 py-3 rounded-lg [font-family:'Inter',sans-serif] disabled:opacity-50"
                      >
                        <QrCode className="w-5 h-5 mr-2" />
                        Активировать сканер QR-кода
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="w-48 h-48 mx-auto bg-white rounded-xl border-2 border-gray-300 flex items-center justify-center">
                      {/* Simplified QR Code representation */}
                      <div className="grid grid-cols-8 gap-1 p-4">
                        {Array.from({ length: 64 }, (_, i) => (
                          <div
                            key={i}
                            className={`w-2 h-2 ${
                              Math.random() > 0.5 ? 'bg-black' : 'bg-white'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 [font-family:'Inter',sans-serif] mb-2">
                        QR-код активирован
                      </h3>
                      <p className="text-gray-600 [font-family:'Inter',sans-serif] mb-6">
                        Покажите этот QR-код сотруднику для получения заказа
                      </p>
                      <div className="space-y-3 text-sm [font-family:'Inter',sans-serif]">
                        <div className="flex justify-between">
                          <span className="text-gray-600">Дата:</span>
                          <span className="text-gray-900">{orderDate}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Место получения:</span>
                          <span className="text-gray-900">{pickupLocation}</span>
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
                className="px-6 py-3 [font-family:'Inter',sans-serif]"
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