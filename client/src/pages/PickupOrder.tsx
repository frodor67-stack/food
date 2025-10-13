import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { QrCode } from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/context/AuthContext";
import { getInitials } from "@/lib/utils";

export const PickupOrder = (): JSX.Element => {
  const { user, logout } = useAuth();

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
            <Link href="/my-orders" className="text-gray-600 text-sm font-medium [font-family:'Inter',sans-serif] hover:text-gray-900 pb-2 whitespace-nowrap">
              Мои заказы
            </Link>
            <Link href="/pickup" className="text-red-600 text-sm font-medium [font-family:'Inter',sans-serif] border-b-2 border-red-600 pb-2 whitespace-nowrap">
              Получение заказа
            </Link>
            <Link href="/user/profile" className="text-gray-600 text-sm font-medium [font-family:'Inter',sans-serif] hover:text-gray-900 pb-2 whitespace-nowrap">
              Профиль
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

        {/* Employee QR Code - Always visible */}
        {user?.qrCode ? (
          <Card className="border border-gray-200 bg-white">
            <CardContent className="p-6 sm:p-8">
              <div className="text-center">
                <h3 className="text-lg sm:text-xl font-semibold text-gray-900 [font-family:'Inter',sans-serif] mb-6">
                  Ваш QR-код для получения заказа
                </h3>
                <div className="w-64 h-64 sm:w-80 sm:h-80 mx-auto bg-white rounded-xl border-4 border-gray-100 flex items-center justify-center p-4 sm:p-6">
                  <img 
                    src={user.qrCode} 
                    alt="Employee QR Code" 
                    className="w-full h-full object-contain"
                    data-testid="img-employee-qr"
                  />
                </div>
                <div className="mt-6 space-y-3 text-sm sm:text-base [font-family:'Inter',sans-serif]">
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-gray-900 font-semibold text-lg mb-2">{user.fullName}</p>
                    <p className="text-gray-600">Табельный номер: <span className="font-medium text-gray-900">{user.employeeId}</span></p>
                  </div>
                  <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-sm text-blue-800">
                      <QrCode className="w-4 h-4 inline mr-2" />
                      Покажите этот QR-код оператору для получения вашего заказа
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="border border-gray-200">
            <CardContent className="p-6 sm:p-8">
              <div className="text-center text-gray-500">
                <p className="text-sm sm:text-base [font-family:'Inter',sans-serif]">
                  QR-код не сгенерирован. Обратитесь к администратору.
                </p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};