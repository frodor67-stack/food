import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ShoppingCart, Users, Building2, FileText, Truck, QrCode, Settings, Info, LogOut } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/context/AuthContext";
import { useQuery, useMutation } from "@tanstack/react-query";
import type { Organization } from "@shared/schema";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";

const pickupSetupSchema = z.object({
  organizationId: z.string().min(1, "Выберите организацию"),
  location: z.string().min(1, "Введите место выдачи"),
});

type PickupSetupForm = z.infer<typeof pickupSetupSchema>;

export const AdminPickup = (): JSX.Element => {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const [location] = useLocation();
  const [qrGenerated, setQrGenerated] = React.useState(false);
  const [currentSetup, setCurrentSetup] = React.useState({
    organization: "Не выбрана",
    location: "Не выбрано",
    qrStatus: "Не сгенерирован"
  });

  const { data: organizations = [] } = useQuery({
    queryKey: ['/api/organizations'],
    enabled: user?.role === 'admin',
  });

  const form = useForm<PickupSetupForm>({
    resolver: zodResolver(pickupSetupSchema),
    defaultValues: {
      organizationId: "",
      location: "",
    },
  });

  const currentPage = location.includes('/admin/users') ? 'users' :
                     location.includes('/admin/organizations') ? 'organizations' :
                     location.includes('/admin/reports') ? 'reports' :
                     location.includes('/admin/pickup') ? 'pickup' : 'orders';

  const menuItems = [
    { id: 'orders', label: 'Заказы', icon: ShoppingCart, href: '/admin/orders' },
    { id: 'users', label: 'Пользователи', icon: Users, href: '/admin/users' },
    { id: 'organizations', label: 'Организации', icon: Building2, href: '/admin/organizations' },
    { id: 'reports', label: 'Отчеты', icon: FileText, href: '/admin/reports' },
    { id: 'pickup', label: 'Выдача заказов', icon: Truck, href: '/admin/pickup' },
  ];

  const generateQRCode = (data: PickupSetupForm) => {
    const org = (organizations as Organization[]).find((o) => o.id.toString() === data.organizationId);
    
    // Симуляция генерации QR-кода
    setTimeout(() => {
      setQrGenerated(true);
      setCurrentSetup({
        organization: org?.name || "Неизвестная организация",
        location: data.location,
        qrStatus: "Сгенерирован"
      });
      
      toast({
        title: "QR-код сгенерирован",
        description: "QR-код для выдачи заказов успешно создан",
      });
    }, 1000);
  };

  const onSubmit = (data: PickupSetupForm) => {
    generateQRCode(data);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <div className="w-64 bg-white border-r border-gray-200 flex flex-col">
        <div className="p-6">
          <h1 className="text-lg font-semibold text-gray-900">Система выдачи заказов</h1>
        </div>
        
        <nav className="flex-1 px-4 space-y-2">
          {menuItems.map((item) => {
            const isActive = currentPage === item.id;
            const Icon = item.icon;
            
            return (
              <Link
                key={item.id}
                href={item.href}
                className={`flex items-center space-x-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive 
                    ? 'bg-blue-600 text-white' 
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-gray-200">
          <Button
            variant="ghost"
            size="sm"
            onClick={logout}
            className="w-full justify-start text-gray-600 hover:text-gray-900"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Выйти
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Выдача заказов</h1>
              <p className="text-gray-600">Настройка места выдачи и генерация QR-кода для сканирования</p>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-xs font-medium text-white">
                AD
              </div>
              <span className="text-sm text-gray-600">Администратор</span>
            </div>
          </div>
        </div>

        <main className="flex-1 p-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Setup Form */}
            <Card className="border border-gray-200">
              <CardContent className="p-6">
                <div className="flex items-center space-x-2 mb-6">
                  <div className="w-6 h-6 bg-blue-600 rounded flex items-center justify-center">
                    <Settings className="w-4 h-4 text-white" />
                  </div>
                  <h2 className="text-lg font-semibold text-gray-900">Настройка места выдачи</h2>
                </div>

                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="organization" className="text-sm font-medium text-gray-700">
                      Организация
                    </Label>
                    <Controller
                      name="organizationId"
                      control={form.control}
                      render={({ field }) => (
                        <Select value={field.value} onValueChange={field.onChange}>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Выберите организацию" />
                          </SelectTrigger>
                          <SelectContent>
                            {(organizations as Organization[]).map((org) => (
                              <SelectItem key={org.id} value={org.id.toString()}>
                                {org.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                    {form.formState.errors.organizationId && (
                      <p className="text-sm text-red-600">{form.formState.errors.organizationId.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="location" className="text-sm font-medium text-gray-700">
                      Место выдачи
                    </Label>
                    <Input
                      id="location"
                      placeholder="Введите место выдачи"
                      className="w-full"
                      {...form.register("location")}
                    />
                    {form.formState.errors.location && (
                      <p className="text-sm text-red-600">{form.formState.errors.location.message}</p>
                    )}
                  </div>

                  {/* Info Block */}
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="flex items-start space-x-3">
                      <Info className="w-5 h-5 text-blue-600 mt-0.5" />
                      <div>
                        <h3 className="text-sm font-medium text-blue-900 mb-1">Информация</h3>
                        <p className="text-sm text-blue-700">
                          QR-код будет автоматически сгенерирован после выбора 
                          организации и места выдачи. Код содержит уникальный 
                          идентификатор точки выдачи.
                        </p>
                      </div>
                    </div>
                  </div>

                  <Button
                    type="submit"
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                    disabled={form.formState.isSubmitting}
                  >
                    <QrCode className="w-4 h-4 mr-2" />
                    {form.formState.isSubmitting ? "Генерация..." : "Сгенерировать QR-код"}
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* QR Code Display */}
            <Card className="border border-gray-200">
              <CardContent className="p-6">
                <div className="flex items-center space-x-2 mb-6">
                  <div className="w-6 h-6 bg-green-600 rounded flex items-center justify-center">
                    <QrCode className="w-4 h-4 text-white" />
                  </div>
                  <h2 className="text-lg font-semibold text-gray-900">QR-код для выдачи</h2>
                </div>

                <div className="text-center">
                  {qrGenerated ? (
                    <div className="space-y-4">
                      <div className="w-48 h-48 bg-white border-2 border-gray-300 rounded-lg mx-auto flex items-center justify-center">
                        <div className="grid grid-cols-8 gap-1">
                          {Array.from({ length: 64 }, (_, i) => (
                            <div 
                              key={i} 
                              className={`w-2 h-2 ${Math.random() > 0.5 ? 'bg-black' : 'bg-white'}`}
                            />
                          ))}
                        </div>
                      </div>
                      <p className="text-sm text-gray-600">QR-код готов к использованию</p>
                    </div>
                  ) : (
                    <div className="py-16">
                      <div className="w-16 h-16 bg-gray-200 rounded-lg mx-auto mb-4 flex items-center justify-center">
                        <QrCode className="w-8 h-8 text-gray-400" />
                      </div>
                      <p className="text-gray-500 text-sm">QR-код будет отображен здесь</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Active Settings */}
          <Card className="border border-gray-200 mt-8">
            <CardContent className="p-6">
              <div className="flex items-center space-x-2 mb-6">
                <div className="w-6 h-6 bg-purple-600 rounded flex items-center justify-center">
                  <span className="text-white text-xs">≡</span>
                </div>
                <h2 className="text-lg font-semibold text-gray-900">Активные настройки</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <Label className="text-sm font-medium text-gray-600">Текущая организация</Label>
                  <p className="text-sm text-gray-900 mt-1">{currentSetup.organization}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-600">Место выдачи</Label>
                  <p className="text-sm text-gray-900 mt-1">{currentSetup.location}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-600">Статус QR-кода</Label>
                  <p className={`text-sm mt-1 ${
                    currentSetup.qrStatus === "Сгенерирован" 
                      ? "text-green-600" 
                      : "text-red-600"
                  }`}>
                    {currentSetup.qrStatus}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  );
};