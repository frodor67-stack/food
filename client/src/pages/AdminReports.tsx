import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ShoppingCart, Users, Building2, FileText, Truck, Download, Eye, LogOut, Lock } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/context/AuthContext";
import { useQuery } from "@tanstack/react-query";
import type { Organization } from "@shared/schema";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const reportSchema = z.object({
  startDate: z.string().min(1, "Выберите дату начала"),
  endDate: z.string().min(1, "Выберите дату окончания"),
  organizationId: z.string().optional(),
  location: z.string().optional(),
  reportType: z.enum(["by_days", "by_organizations", "by_locations"]),
});

type ReportForm = z.infer<typeof reportSchema>;

export const AdminReports = (): JSX.Element => {
  const { user, logout } = useAuth();
  const [location] = useLocation();

  const { data: organizations = [] } = useQuery({
    queryKey: ['/api/organizations'],
    enabled: user?.role === 'admin',
  });

  const form = useForm<ReportForm>({
    resolver: zodResolver(reportSchema),
    defaultValues: {
      startDate: "",
      endDate: "",
      organizationId: "all",
      location: "",
      reportType: "by_days",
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

  const mockReportData = [
    {
      organization: "ООО \"Технологии\"",
      location: "Склад №1",
      employeeId: "001234",
      employee: "Иванов Иван Иванович",
      pickupDate: "10.06.2025"
    },
    {
      organization: "АО \"Производство\"", 
      location: "Офис центральный",
      employeeId: "002567",
      employee: "Петрова Анна Сергеевна",
      pickupDate: "11.06.2025"
    },
    {
      organization: "ИП Иванов",
      location: "Филиал Север",
      employeeId: "003891",
      employee: "Сидоров Петр Александрович",
      pickupDate: "12.06.2025"
    }
  ];

  const onSubmit = (data: ReportForm) => {
    console.log("Generating report:", data);
  };

  const exportPDF = () => {
    console.log("Exporting PDF");
  };

  const exportExcel = () => {
    console.log("Exporting Excel");
  };

  const previewReport = () => {
    console.log("Preview report");
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row">
      {/* Sidebar - Desktop */}
      <div className="hidden md:flex md:w-64 bg-white border-r border-gray-200 flex-col">
        <div className="p-4 lg:p-6">
          <h1 className="text-base lg:text-lg font-semibold text-gray-900">Управление</h1>
        </div>
        
        <nav className="flex-1 px-3 lg:px-4 space-y-1 lg:space-y-2 pb-24">
          {menuItems.map((item) => {
            const isActive = currentPage === item.id;
            const Icon = item.icon;
            
            return (
              <Link
                key={item.id}
                href={item.href}
                className={`flex items-center space-x-2 lg:space-x-3 px-2 lg:px-3 py-2 rounded-lg text-xs lg:text-sm font-medium transition-colors ${
                  isActive 
                    ? 'bg-red-600 text-white' 
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                <Icon className="w-4 h-4 lg:w-5 lg:h-5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Mobile Navigation */}
      <div className="md:hidden bg-white border-b border-gray-200">
        <div className="flex items-center justify-between p-4">
          <h1 className="text-lg font-semibold text-gray-900">Управление</h1>
          <Button variant="ghost" size="sm" onClick={logout} className="text-sm">
            <LogOut className="w-4 h-4 mr-1" />
            Выйти
          </Button>
        </div>
        <nav className="flex overflow-x-auto pb-2 px-4 space-x-2">
          {menuItems.map((item) => {
            const isActive = currentPage === item.id;
            const Icon = item.icon;
            
            return (
              <Link
                key={item.id}
                href={item.href}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  isActive 
                    ? 'bg-red-600 text-white' 
                    : 'text-gray-600 bg-gray-100'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mb-6 sm:mb-8">
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">
              Отчеты
            </h1>
            <p className="text-gray-600">
              Формирование и выгрузка отчетов по организациям и местам выдачи
            </p>
          </div>

          {/* Report Parameters */}
          <Card className="border border-gray-200 mb-8">
            <CardContent className="p-6">
              <div className="flex items-center space-x-2 mb-6">
                <div className="w-6 h-6 bg-red-600 rounded flex items-center justify-center">
                  <span className="text-white text-xs">▼</span>
                </div>
                <h2 className="text-lg font-semibold text-gray-900">Параметры отчета</h2>
              </div>

              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Period */}
                  <div className="space-y-4">
                    <Label className="text-sm font-medium text-gray-700">Период</Label>
                    <div className="space-y-2">
                      <div>
                        <Label htmlFor="startDate" className="text-xs text-gray-600">Дата начала</Label>
                        <Input
                          id="startDate"
                          type="date"
                          className="w-full"
                          {...form.register("startDate")}
                        />
                      </div>
                      <div>
                        <Label htmlFor="endDate" className="text-xs text-gray-600">Дата окончания</Label>
                        <Input
                          id="endDate"
                          type="date"
                          className="w-full"
                          {...form.register("endDate")}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Organization */}
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-gray-700">Организация</Label>
                    <Controller
                      name="organizationId"
                      control={form.control}
                      render={({ field }) => (
                        <Select value={field.value} onValueChange={field.onChange}>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Выберите организацию" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">Все организации</SelectItem>
                            {(organizations as Organization[]).map((org) => (
                              <SelectItem key={org.id} value={org.id.toString()}>
                                {org.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>

                  {/* Location */}
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-gray-700">Место выдачи</Label>
                    <Input
                      placeholder="Выберите место выдачи"
                      className="w-full"
                      {...form.register("location")}
                    />
                  </div>
                </div>

                {/* Report Type */}
                <div className="space-y-4">
                  <Label className="text-sm font-medium text-gray-700">Тип отчета</Label>
                  <Controller
                    name="reportType"
                    control={form.control}
                    render={({ field }) => (
                      <RadioGroup value={field.value} onValueChange={field.onChange} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="flex items-center space-x-2 p-4 border rounded-lg">
                          <RadioGroupItem value="by_days" id="by_days" />
                          <div>
                            <Label htmlFor="by_days" className="font-medium">По дням</Label>
                            <p className="text-xs text-gray-600">Детализация по датам</p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2 p-4 border rounded-lg">
                          <RadioGroupItem value="by_organizations" id="by_organizations" />
                          <div>
                            <Label htmlFor="by_organizations" className="font-medium">По организациям</Label>
                            <p className="text-xs text-gray-600">Группировка по компаниям</p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2 p-4 border rounded-lg">
                          <RadioGroupItem value="by_locations" id="by_locations" />
                          <div>
                            <Label htmlFor="by_locations" className="font-medium">По местам</Label>
                            <p className="text-xs text-gray-600">Группировка по местам выдачи</p>
                          </div>
                        </div>
                      </RadioGroup>
                    )}
                  />
                </div>

                {/* Action Buttons */}
                <div className="flex space-x-4">
                  <Button 
                    type="button"
                    onClick={exportPDF}
                    className="bg-red-600 hover:bg-red-700 text-white"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Выгрузить PDF
                  </Button>
                  <Button 
                    type="button"
                    onClick={exportExcel}
                    className="bg-green-600 hover:bg-green-700 text-white"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Выгрузить Excel
                  </Button>
                  <Button 
                    type="button"
                    onClick={previewReport}
                    className="bg-red-600 hover:bg-red-700 text-white"
                  >
                    <Eye className="w-4 h-4 mr-2" />
                    Предварительный просмотр
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Report Preview */}
          <Card className="border border-gray-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-2">
                  <div className="w-6 h-6 bg-red-600 rounded flex items-center justify-center">
                    <Eye className="w-4 h-4 text-white" />
                  </div>
                  <h2 className="text-lg font-semibold text-gray-900">Предварительный просмотр отчета</h2>
                </div>
                <span className="text-sm text-gray-500">Обновлено: 12.06.2025 11:58</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Наименование организации</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Место выдачи</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Табельный номер</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">ФИО сотрудника</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Дата выдачи</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mockReportData.map((item, index) => (
                      <tr key={index} className="border-b border-gray-100">
                        <td className="py-4 px-4 text-sm text-gray-900">{item.organization}</td>
                        <td className="py-4 px-4 text-sm text-gray-600">{item.location}</td>
                        <td className="py-4 px-4 text-sm text-gray-600">{item.employeeId}</td>
                        <td className="py-4 px-4 text-sm text-gray-600">{item.employee}</td>
                        <td className="py-4 px-4 text-sm text-gray-600">{item.pickupDate}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between mt-6">
                <p className="text-sm text-gray-600">Показано 3 из 156 записей</p>
                <div className="flex items-center space-x-2">
                  <Button variant="outline" size="sm">Предыдущая</Button>
                  <Button size="sm" className="bg-red-600 text-white">1</Button>
                  <Button variant="outline" size="sm">2</Button>
                  <Button variant="outline" size="sm">3</Button>
                  <Button variant="outline" size="sm">Следующая</Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </main>
      </div>

      {/* Fixed Footer - Left Bottom Corner */}
      <div className="fixed bottom-4 left-4 z-50 flex flex-col gap-2">
        <Link
          href="/admin/change-password"
          className="flex items-center space-x-2 px-4 py-2 bg-white rounded-lg shadow-lg border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
        >
          <Lock className="w-4 h-4" />
          <span>Изменить пароль</span>
        </Link>
        <Button
          onClick={logout}
          className="flex items-center justify-center space-x-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg shadow-lg"
          data-testid="button-logout"
        >
          <LogOut className="w-4 h-4" />
          <span>Выйти</span>
        </Button>
      </div>
    </div>
  );
};