import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Upload, Trash2, Plus } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/context/AuthContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { Organization, User } from "@shared/schema";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const createUserSchema = z.object({
  fullName: z.string().min(1, "Введите ФИО"),
  email: z.string().email("Некорректный email").min(1, "Введите email"),
  organizationId: z.string().min(1, "Выберите организацию"),
  employeeId: z.string().min(1, "Введите табельный номер"),
  password: z.string().min(6, "Пароль должен содержать минимум 6 символов"),
});

type CreateUserForm = z.infer<typeof createUserSchema>;

export const AdminUsers = (): JSX.Element => {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [location] = useLocation();
  const [searchTerm, setSearchTerm] = React.useState("");

  const { data: users = [], isLoading } = useQuery<User[]>({
    queryKey: ['/api/users'],
    enabled: user?.role === 'admin',
  });

  const { data: organizations = [] } = useQuery({
    queryKey: ['/api/organizations'],
  });

  const form = useForm<CreateUserForm>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      fullName: "",
      email: "",
      organizationId: "",
      employeeId: "",
      password: "",
    },
  });

  const createUserMutation = useMutation({
    mutationFn: async (data: CreateUserForm) => {
      const org = (organizations as Organization[]).find((o) => o.id.toString() === data.organizationId);
      const username = `${org?.code}-${data.employeeId}`;
      return await apiRequest("/api/register", "POST", { 
        username,
        password: data.password,
        fullName: data.fullName,
        email: data.email,
        organizationId: parseInt(data.organizationId),
        employeeId: data.employeeId,
      });
    },
    onSuccess: () => {
      toast({
        title: "Пользователь создан",
        description: "Новый пользователь успешно добавлен в систему",
      });
      form.reset();
      queryClient.invalidateQueries({ queryKey: ['/api/users'] });
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка создания",
        description: error.message || "Не удалось создать пользователя",
        variant: "destructive",
      });
    },
  });

  const filteredUsers = users.filter((user: User) => 
    user.username?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const mockUsers = [
    {
      id: 1,
      fullName: "Иванов Иван Иванович",
      organization: "ООО \"Компания А\"",
      employeeId: "001",
      email: "ivan@company-a.ru",
      status: "Активен"
    },
    {
      id: 2,
      fullName: "Петрова Анна Сергеевна",
      organization: "ООО \"Компания Б\"",
      employeeId: "002",
      email: "anna@company-b.ru",
      status: "Активен"
    },
    {
      id: 3,
      fullName: "Сидоров Петр Александрович",
      organization: "ООО \"Компания В\"",
      employeeId: "003",
      email: "petr@company-c.ru",
      status: "Неактивен"
    }
  ];

  const onSubmit = (data: CreateUserForm) => {
    createUserMutation.mutate(data);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center space-x-8">
              <h1 className="text-xl font-semibold text-gray-900">Панель администратора</h1>
              
              <nav className="hidden md:flex space-x-8">
                <Link href="/admin/orders" className="text-gray-600 hover:text-gray-900 pb-4">
                  Заказы
                </Link>
                <Link href="/admin/users" className="text-blue-600 border-b-2 border-blue-600 pb-4">
                  Пользователи
                </Link>
                <Link href="/admin/organizations" className="text-gray-600 hover:text-gray-900 pb-4">
                  Организации
                </Link>
                <Link href="/admin/reports" className="text-gray-600 hover:text-gray-900 pb-4">
                  Отчеты
                </Link>
                <Link href="/admin/pickup" className="text-gray-600 hover:text-gray-900 pb-4">
                  Выдача
                </Link>
              </nav>
            </div>

            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-xs font-medium text-white">
                AD
              </div>
              <Button variant="ghost" size="sm" onClick={logout}>
                Выйти
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Управление пользователями
          </h1>
          <p className="text-gray-600">
            Создание и управление пользователями системы
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Create User Form */}
          <Card className="border border-gray-200">
            <CardContent className="p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-6">Создать пользователя</h2>
              
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="fullName" className="text-sm font-medium text-gray-700">
                    ФИО
                  </Label>
                  <Input
                    id="fullName"
                    placeholder="Введите полное имя"
                    className="w-full"
                    {...form.register("fullName")}
                  />
                  {form.formState.errors.fullName && (
                    <p className="text-sm text-red-600">{form.formState.errors.fullName.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-medium text-gray-700">
                    Email
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="user@example.com"
                    className="w-full"
                    {...form.register("email")}
                  />
                  {form.formState.errors.email && (
                    <p className="text-sm text-red-600">{form.formState.errors.email.message}</p>
                  )}
                </div>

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
                  <Label htmlFor="employeeId" className="text-sm font-medium text-gray-700">
                    Табельный номер
                  </Label>
                  <Input
                    id="employeeId"
                    placeholder="1234"
                    className="w-full"
                    {...form.register("employeeId")}
                  />
                  {form.formState.errors.employeeId && (
                    <p className="text-sm text-red-600">{form.formState.errors.employeeId.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password" className="text-sm font-medium text-gray-700">
                    Пароль
                  </Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="Минимум 6 символов"
                    className="w-full"
                    {...form.register("password")}
                  />
                  {form.formState.errors.password && (
                    <p className="text-sm text-red-600">{form.formState.errors.password.message}</p>
                  )}
                </div>

                <Button
                  type="submit"
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                  disabled={createUserMutation.isPending}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  {createUserMutation.isPending ? "Создание..." : "Создать пользователя"}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Upload from File */}
          <Card className="border border-gray-200">
            <CardContent className="p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-6">Загрузка из файла</h2>
              
              <div className="text-center py-12 border-2 border-dashed border-gray-300 rounded-lg">
                <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-sm text-gray-600 mb-4">
                  Перетащите JSON файл сюда или нажмите для выбора
                </p>
                <Button variant="outline">
                  Выбрать файл
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Users List */}
        <Card className="border border-gray-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-gray-900">Список пользователей</h2>
              <div className="flex items-center space-x-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input
                    placeholder="Поиск пользователей..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 w-64"
                  />
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">ФИО</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Организация</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Табельный №</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Email</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Статус</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Действия</th>
                  </tr>
                </thead>
                <tbody>
                  {mockUsers.map((user) => (
                    <tr key={user.id} className="border-b border-gray-100">
                      <td className="py-4 px-4 text-sm font-medium text-gray-900">{user.fullName}</td>
                      <td className="py-4 px-4 text-sm text-gray-600">{user.organization}</td>
                      <td className="py-4 px-4 text-sm text-gray-600">{user.employeeId}</td>
                      <td className="py-4 px-4 text-sm text-gray-600">{user.email}</td>
                      <td className="py-4 px-4">
                        <Badge 
                          variant={user.status === "Активен" ? "default" : "secondary"}
                          className={user.status === "Активен" ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"}
                        >
                          {user.status}
                        </Badge>
                      </td>
                      <td className="py-4 px-4">
                        <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};