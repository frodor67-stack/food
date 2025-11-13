import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ShoppingCart, Users, Building2, FileText, Search, Upload, Trash2, Plus, LogOut, Edit, Lock, QrCode } from "lucide-react";
import { PrintQRCodes } from '@/components/PrintQRCodes';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/context/AuthContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { Organization, User } from "@shared/schema";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/context/LanguageContext";

const createUserSchema = z.object({
  fullName: z.string().min(1, "Введите ФИО"),
  email: z.string().email("Некорректный email").optional().or(z.literal("")),
  organizationId: z.string().min(1, "Выберите организацию"),
  employeeId: z.string().min(1, "Введите табельный номер"),
  password: z.string()
    .min(6, "Пароль должен содержать минимум 6 символов")
    .refine((val) => val !== "123456", {
      message: "Пароль не может быть \"123456\". Придумайте другой пароль",
    }),
});

const editUserSchema = z.object({
  username: z.string().min(1, "Введите логин (username)"),
  fullName: z.string().min(1, "Введите ФИО"),
  email: z.string().email("Некорректный email").optional().or(z.literal("")),
  organizationId: z.string().min(1, "Выберите организацию"),
  employeeId: z.string().min(1, "Введите табельный номер"),
  password: z.string().optional().refine(
    (val) => !val || (val.length >= 6 && val !== "123456"),
    { message: "Пароль должен содержать минимум 6 символов и не может быть \"123456\"" }
  ),
});

type CreateUserForm = z.infer<typeof createUserSchema>;
type EditUserForm = z.infer<typeof editUserSchema>;

export const AdminUsers = (): JSX.Element => {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [location] = useLocation();
  const { t } = useLanguage();
  const [searchTerm, setSearchTerm] = React.useState("");
  const [editingUser, setEditingUser] = React.useState<User | null>(null);
  const [isPrintQRDialogOpen, setIsPrintQRDialogOpen] = React.useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [isBulkUploadModalOpen, setIsBulkUploadModalOpen] = React.useState(false);
  const [uploadResults, setUploadResults] = React.useState<any>(null);
  const [currentUserPage, setCurrentUserPage] = React.useState(1);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const { data: users = [], isLoading } = useQuery<User[]>({
    queryKey: ['/api/users'],
    enabled: user?.role === 'admin',
  });

  const { data: organizations = [] } = useQuery<Organization[]>({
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

  const editForm = useForm<EditUserForm>({
    resolver: zodResolver(editUserSchema),
    defaultValues: {
      username: "",
      fullName: "",
      email: "",
      organizationId: "",
      employeeId: "",
      password: "",
    },
  });

  const createUserMutation = useMutation({
    mutationFn: async (data: CreateUserForm) => {
      // Username - это табельный номер (последние 4 цифры)
      const username = data.employeeId;
      return await apiRequest("/api/register", "POST", { 
        username,
        password: data.password,
        fullName: data.fullName,
        email: data.email || null,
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

  const updateUserMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number, data: EditUserForm }) => {
      // Передаем password только если он заполнен (не пустая строка)
      const updatePayload: any = {
        username: data.username,
        fullName: data.fullName,
        email: data.email || null,
        organizationId: parseInt(data.organizationId),
        employeeId: data.employeeId,
      };
      
      // Добавляем пароль только если он был указан
      if (data.password && data.password.length > 0) {
        updatePayload.password = data.password;
      }
      
      return await apiRequest(`/api/users/${id}`, "PUT", updatePayload);
    },
    onSuccess: () => {
      toast({
        title: "Пользователь обновлен",
        description: "Данные пользователя успешно изменены",
      });
      setIsEditDialogOpen(false);
      setEditingUser(null);
      editForm.reset();
      queryClient.invalidateQueries({ queryKey: ['/api/users'] });
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка обновления",
        description: error.message || "Не удалось обновить пользователя",
        variant: "destructive",
      });
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: async ({ id, force }: { id: number, force?: boolean }) => {
      const url = force ? `/api/users/${id}?force=true` : `/api/users/${id}`;
      return await apiRequest(url, "DELETE");
    },
    onSuccess: () => {
      toast({
        title: "Пользователь удален",
        description: "Пользователь успешно удален из системы",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/users'] });
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка удаления",
        description: error.message || "Не удалось удалить пользователя",
        variant: "destructive",
      });
    },
  });

  const deleteAllEmployeesMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("/api/users/bulk/employees", "DELETE");
    },
    onSuccess: (data: any) => {
      toast({
        title: "Сотрудники удалены",
        description: `Успешно удалено сотрудников: ${data.deletedCount}`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/users'] });
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка массового удаления",
        description: error.message || "Не удалось удалить сотрудников",
        variant: "destructive",
      });
    },
  });

  // Мутация для массовой загрузки пользователей
  const bulkUploadMutation = useMutation({
    mutationFn: async (usersData: any[]) => {
      return await apiRequest("/api/users/bulk-upload", "POST", usersData);
    },
    onSuccess: (data: any) => {
      setUploadResults(data.results);
      setIsBulkUploadModalOpen(true);
      toast({
        title: "Загрузка завершена",
        description: data.message,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/users'] });
      queryClient.invalidateQueries({ queryKey: ['/api/organizations'] });
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка загрузки",
        description: error.message || "Ошибка при массовой загрузке пользователей",
        variant: "destructive",
      });
    },
  });

  // Обработчик загрузки JSON файла
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/json') {
      toast({
        title: "Неверный формат файла",
        description: "Пожалуйста, выберите JSON файл",
        variant: "destructive",
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const jsonData = JSON.parse(e.target?.result as string);
        if (!Array.isArray(jsonData)) {
          throw new Error("JSON должен содержать массив объектов");
        }
        bulkUploadMutation.mutate(jsonData);
      } catch (error: any) {
        toast({
          title: "Ошибка чтения файла",
          description: error.message || "Некорректный JSON файл",
          variant: "destructive",
        });
      }
    };
    reader.readAsText(file);
  };

  const filteredUsers = users.filter((user: User) => {
    const matchesSearch = !searchTerm || 
      user.username?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.employeeId?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === "all" || 
      (statusFilter === "active" && user.role !== "inactive") ||
      (statusFilter === "inactive" && user.role === "inactive");
    
    return matchesSearch && matchesStatus;
  });

  // Pagination for users
  const USERS_PER_PAGE = 25;
  const totalUserPages = Math.ceil(filteredUsers.length / USERS_PER_PAGE);
  const startUserIndex = (currentUserPage - 1) * USERS_PER_PAGE;
  const endUserIndex = startUserIndex + USERS_PER_PAGE;
  const paginatedUsers = filteredUsers.slice(startUserIndex, endUserIndex);

  // Reset to page 1 when search/filter changes
  React.useEffect(() => {
    setCurrentUserPage(1);
  }, [searchTerm, statusFilter]);

  // Clamp current page to valid range when total pages changes
  React.useEffect(() => {
    if (currentUserPage > totalUserPages && totalUserPages > 0) {
      setCurrentUserPage(totalUserPages);
    }
  }, [totalUserPages, currentUserPage]);

  const currentPage = location.includes('/admin/users') ? 'users' :
                     location.includes('/admin/organizations') ? 'organizations' :
                     location.includes('/admin/reports') ? 'reports' : 'orders';

  const menuItems = [
    { id: 'orders', label: t('admin.orders'), icon: ShoppingCart, href: '/admin/orders' },
    { id: 'users', label: t('admin.users'), icon: Users, href: '/admin/users' },
    { id: 'organizations', label: t('admin.organizations'), icon: Building2, href: '/admin/organizations' },
    { id: 'reports', label: t('admin.reports'), icon: FileText, href: '/admin/reports' },
  ];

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

  const onEditSubmit = (data: EditUserForm) => {
    if (editingUser) {
      updateUserMutation.mutate({ id: editingUser.id, data });
    }
  };

  const handleEditUser = (user: User) => {
    setEditingUser(user);
    const org = (organizations as Organization[]).find(o => o.id === user.organizationId);
    editForm.reset({
      username: user.username || "",
      fullName: user.fullName || "",
      email: user.email || "",
      organizationId: user.organizationId?.toString() || "",
      employeeId: user.employeeId || "",
      password: "",
    });
    setIsEditDialogOpen(true);
  };

  const handleDeleteUser = (id: number) => {
    const confirmMessage = "Вы уверены, что хотите удалить этого пользователя?\n\nВНИМАНИЕ: Если у пользователя есть заказы, они также будут удалены.";
    if (window.confirm(confirmMessage)) {
      deleteUserMutation.mutate({ id, force: true });
    }
  };

  const handleDeleteAllEmployees = () => {
    const employeesCount = users.filter((u: User) => u.role === 'user').length;
    if (employeesCount === 0) {
      toast({
        title: "Нет сотрудников",
        description: "В системе нет сотрудников для удаления",
        variant: "destructive",
      });
      return;
    }
    
    const confirmMessage = `Вы уверены, что хотите удалить ВСЕХ сотрудников?\n\nБудет удалено: ${employeesCount} сотрудников\n\nВНИМАНИЕ: Это действие необратимо! Все сотрудники и их заказы будут безвозвратно удалены.\n\nАдминистраторы и операторы НЕ будут удалены.`;
    if (window.confirm(confirmMessage)) {
      deleteAllEmployeesMutation.mutate();
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row">
      {/* Sidebar - Desktop */}
      <div className="hidden md:flex md:w-64 bg-white border-r border-gray-200 flex-col">
        <div className="p-4 lg:p-6">
          <h1 className="text-base lg:text-lg font-semibold text-gray-900">{t('admin.management')}</h1>
        </div>
        
        <nav className="flex-1 px-3 lg:px-4 space-y-1 lg:space-y-2">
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
          <h1 className="text-lg font-semibold text-gray-900">{t('admin.management')}</h1>
          <Button variant="ghost" size="sm" onClick={logout} className="text-sm">
            <LogOut className="w-4 h-4 mr-1" />
            {t('common.logout')}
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
          {/* Header with user actions */}
          <div className="flex justify-end items-center mb-6 gap-2">
            <Link
              href="/admin/change-password"
              className="flex items-center space-x-2 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              data-testid="button-change-password"
            >
              <Lock className="w-4 h-4" />
              <span>Изменить пароль</span>
            </Link>
            <Button
              onClick={logout}
              variant="outline"
              size="sm"
              className="flex items-center space-x-2"
              data-testid="button-logout"
            >
              <LogOut className="w-4 h-4" />
              <span>Выйти</span>
            </Button>
          </div>

          <div className="mb-6 sm:mb-8">
            <div className="flex items-center justify-between">
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">
                Пользователи
              </h1>
              <Button 
                onClick={() => setIsPrintQRDialogOpen(true)}
                variant="outline"
                size="sm"
                data-testid="button-print-qr-codes"
              >
                <QrCode className="w-4 h-4 mr-2" />
                {t('qr.printQRCodes')}
              </Button>
            </div>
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
                      Email (необязательно)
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
                    className="w-full bg-red-600 hover:bg-red-700 text-white"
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
                
                <div className="text-center py-12 border-2 border-dashed border-gray-300 rounded-lg hover:border-gray-400 transition-colors">
                  <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-sm text-gray-600 mb-4">
                    Загрузите JSON файл с пользователями
                  </p>
                  <p className="text-xs text-gray-500 mb-4">
                    Формат: [{'{"ФизическоеЛицоКод": "ЗК-0003018", "Организация": "Филиал ООО \\"ИнСетКом\\" в Турции", "ФИО": "ADILBEK ABUOV"}'}]<br/>
                    <span className="text-xs text-amber-600">Дубли по коду сотрудника автоматически фильтруются</span>
                  </p>
                  <Button 
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={bulkUploadMutation.isPending}
                  >
                    {bulkUploadMutation.isPending ? "Загрузка..." : "Выбрать файл"}
                  </Button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Users List */}
          <Card className="border border-gray-200">
            <CardContent className="p-4 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 sm:mb-6 gap-3">
                <h2 className="text-base sm:text-lg font-semibold text-gray-900">Список пользователей</h2>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <Input
                      placeholder="Поиск..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 w-full sm:w-48 lg:w-64 text-sm"
                    />
                  </div>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-full sm:w-32 lg:w-40 text-sm">
                      <SelectValue placeholder="Статус" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Все статусы</SelectItem>
                      <SelectItem value="active">Активные</SelectItem>
                      <SelectItem value="inactive">Неактивные</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={handleDeleteAllEmployees}
                    disabled={deleteAllEmployeesMutation.isPending || users.filter((u: User) => u.role === 'user').length === 0}
                    className="w-full sm:w-auto text-sm"
                    data-testid="button-delete-all-employees"
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    {deleteAllEmployeesMutation.isPending ? "Удаление..." : "Удалить всех сотрудников"}
                  </Button>
                </div>
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">ФИО</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Организация</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Табельный №</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Код сотрудника</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Email</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Статус</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Действия</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoading ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-gray-500">
                          Загрузка пользователей...
                        </td>
                      </tr>
                    ) : paginatedUsers.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-gray-500">
                          Пользователи не найдены
                        </td>
                      </tr>
                    ) : (
                      paginatedUsers.map((user) => {
                        const org = (organizations as Organization[]).find(o => o.id === user.organizationId);
                        return (
                          <tr key={user.id} className="border-b border-gray-100">
                            <td className="py-4 px-4 text-sm font-medium text-gray-900">
                              {user.fullName || '-'}
                            </td>
                            <td className="py-4 px-4 text-sm text-gray-600">
                              {org?.name || '-'}
                            </td>
                            <td className="py-4 px-4 text-sm text-gray-600">
                              {user.employeeId || '-'}
                            </td>
                            <td className="py-4 px-4 text-sm text-gray-600">
                              {user.employeeCode || '-'}
                            </td>
                            <td className="py-4 px-4 text-sm text-gray-600">
                              {user.email || '-'}
                            </td>
                            <td className="py-4 px-4">
                              <Badge 
                                variant="default"
                                className="bg-green-100 text-green-800"
                              >
                                Активен
                              </Badge>
                            </td>
                            <td className="py-4 px-4">
                              <div className="flex items-center space-x-2">
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  className="text-red-600 hover:text-red-700"
                                  onClick={() => handleEditUser(user)}
                                >
                                  <Edit className="w-4 h-4" />
                                </Button>
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  className="text-red-600 hover:text-red-700"
                                  onClick={() => handleDeleteUser(user.id)}
                                  disabled={deleteUserMutation.isPending}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card View */}
              <div className="md:hidden space-y-3">
                {isLoading ? (
                  <div className="py-8 text-center text-sm text-gray-500">
                    Загрузка пользователей...
                  </div>
                ) : paginatedUsers.length === 0 ? (
                  <div className="py-8 text-center text-sm text-gray-500">
                    Пользователи не найдены
                  </div>
                ) : (
                  paginatedUsers.map((user) => {
                    const org = (organizations as Organization[]).find(o => o.id === user.organizationId);
                    return (
                      <div key={user.id} className="p-4 bg-gray-50 rounded-lg space-y-3">
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="text-sm font-semibold text-gray-900">{user.fullName || '-'}</p>
                            <p className="text-xs text-gray-600 mt-1">{org?.name || '-'}</p>
                          </div>
                          <Badge className="bg-green-100 text-green-800 text-xs">Активен</Badge>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <span className="text-gray-600">Табельный №:</span>
                            <span className="ml-1 text-gray-900">{user.employeeId || '-'}</span>
                          </div>
                          <div>
                            <span className="text-gray-600">Код сотрудника:</span>
                            <span className="ml-1 text-gray-900">{user.employeeCode || '-'}</span>
                          </div>
                          <div className="col-span-2">
                            <span className="text-gray-600">Email:</span>
                            <span className="ml-1 text-gray-900 truncate block">{user.email || '-'}</span>
                          </div>
                        </div>
                        <div className="flex gap-2 pt-2">
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="flex-1 text-xs text-red-600 border-red-200"
                            onClick={() => handleEditUser(user)}
                          >
                            <Edit className="w-3 h-3 mr-1" />
                            Редактировать
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="flex-1 text-xs text-red-600 border-red-200"
                            onClick={() => handleDeleteUser(user.id)}
                            disabled={deleteUserMutation.isPending}
                          >
                            <Trash2 className="w-3 h-3 mr-1" />
                            Удалить
                          </Button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Pagination */}
              {filteredUsers.length > 0 && (
                <div className="mt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between border-t border-gray-200 pt-4 gap-3">
                  <div className="text-sm text-gray-600">
                    Показано {startUserIndex + 1}-{Math.min(endUserIndex, filteredUsers.length)} из {filteredUsers.length} пользователей
                  </div>
                  {totalUserPages > 1 && (
                    <div className="flex items-center space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentUserPage(prev => Math.max(1, prev - 1))}
                        disabled={currentUserPage === 1}
                        className="text-xs"
                      >
                        Назад
                      </Button>
                      <div className="flex items-center space-x-1">
                        {Array.from({ length: totalUserPages }, (_, i) => i + 1).map(page => {
                          if (
                            page === 1 ||
                            page === totalUserPages ||
                            (page >= currentUserPage - 1 && page <= currentUserPage + 1)
                          ) {
                            return (
                              <Button
                                key={page}
                                variant={page === currentUserPage ? "default" : "outline"}
                                size="sm"
                                onClick={() => setCurrentUserPage(page)}
                                className={`text-xs w-8 h-8 p-0 ${page === currentUserPage ? 'bg-red-600 hover:bg-red-700 text-white' : ''}`}
                              >
                                {page}
                              </Button>
                            );
                          } else if (
                            page === currentUserPage - 2 ||
                            page === currentUserPage + 2
                          ) {
                            return <span key={page} className="text-gray-400">...</span>;
                          }
                          return null;
                        })}
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentUserPage(prev => Math.min(totalUserPages, prev + 1))}
                        disabled={currentUserPage === totalUserPages}
                        className="text-xs"
                      >
                        Вперед
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </main>
      </div>

      {/* Edit User Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Редактировать пользователя</DialogTitle>
          </DialogHeader>
          
          <form onSubmit={editForm.handleSubmit(onEditSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-username" className="text-sm font-medium text-gray-700">
                Логин (Username)
              </Label>
              <Input
                id="edit-username"
                placeholder="Введите логин"
                {...editForm.register("username")}
                data-testid="input-edit-username"
              />
              {editForm.formState.errors.username && (
                <p className="text-sm text-red-600">{editForm.formState.errors.username.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-fullName" className="text-sm font-medium text-gray-700">
                ФИО
              </Label>
              <Input
                id="edit-fullName"
                placeholder="Введите ФИО"
                {...editForm.register("fullName")}
              />
              {editForm.formState.errors.fullName && (
                <p className="text-sm text-red-600">{editForm.formState.errors.fullName.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-email" className="text-sm font-medium text-gray-700">
                Email (необязательно)
              </Label>
              <Input
                id="edit-email"
                type="email"
                placeholder="Введите email"
                {...editForm.register("email")}
              />
              {editForm.formState.errors.email && (
                <p className="text-sm text-red-600">{editForm.formState.errors.email.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-organizationId" className="text-sm font-medium text-gray-700">
                Организация
              </Label>
              <Controller
                name="organizationId"
                control={editForm.control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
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
              {editForm.formState.errors.organizationId && (
                <p className="text-sm text-red-600">{editForm.formState.errors.organizationId.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-employeeId" className="text-sm font-medium text-gray-700">
                Табельный номер
              </Label>
              <Input
                id="edit-employeeId"
                placeholder="Введите табельный номер"
                {...editForm.register("employeeId")}
              />
              {editForm.formState.errors.employeeId && (
                <p className="text-sm text-red-600">{editForm.formState.errors.employeeId.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-password" className="text-sm font-medium text-gray-700">
                Новый пароль (оставьте пустым, чтобы не изменять)
              </Label>
              <Input
                id="edit-password"
                type="password"
                placeholder="Введите новый пароль"
                {...editForm.register("password")}
              />
              {editForm.formState.errors.password && (
                <p className="text-sm text-red-600">{editForm.formState.errors.password.message}</p>
              )}
            </div>

            <div className="flex space-x-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsEditDialogOpen(false)}
                className="flex-1"
              >
                Отмена
              </Button>
              <Button
                type="submit"
                className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                disabled={updateUserMutation.isPending}
              >
                {updateUserMutation.isPending ? "Сохранение..." : "Сохранить"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Модальное окно результатов массовой загрузки */}
      <Dialog open={isBulkUploadModalOpen} onOpenChange={setIsBulkUploadModalOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Результаты массовой загрузки</DialogTitle>
          </DialogHeader>
          
          {uploadResults && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div className="bg-green-50 p-3 rounded-lg">
                  <div className="text-green-800 font-medium">Успешно создано</div>
                  <div className="text-2xl font-bold text-green-600">{uploadResults.success}</div>
                </div>
                <div className="bg-red-50 p-3 rounded-lg">
                  <div className="text-red-800 font-medium">Ошибки</div>
                  <div className="text-2xl font-bold text-red-600">{uploadResults.errors}</div>
                </div>
                <div className="bg-red-50 p-3 rounded-lg">
                  <div className="text-red-800 font-medium">Организаций создано</div>
                  <div className="text-2xl font-bold text-red-600">{uploadResults.organizations?.created || 0}</div>
                </div>
              </div>
              
              {uploadResults.details && uploadResults.details.length > 0 && (
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Детали загрузки:</h4>
                  <div className="max-h-60 overflow-y-auto border rounded-lg">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-3 py-2 text-left">Пользователь</th>
                          <th className="px-3 py-2 text-left">Статус</th>
                        </tr>
                      </thead>
                      <tbody>
                        {uploadResults.details.map((detail: any, index: number) => (
                          <tr key={index} className="border-t">
                            <td className="px-3 py-2">{detail.user}</td>
                            <td className="px-3 py-2">
                              {detail.error ? (
                                <span className="text-red-600">{detail.error}</span>
                              ) : (
                                <span className="text-green-600">{detail.status}</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
              
              <div className="flex justify-end">
                <Button onClick={() => setIsBulkUploadModalOpen(false)}>
                  Закрыть
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Print QR Codes Dialog */}
      <PrintQRCodes 
        users={(users as any || []).filter((u: any) => u.organizationId === user?.organizationId)}
        organizations={organizations || []}
        open={isPrintQRDialogOpen}
        onOpenChange={setIsPrintQRDialogOpen}
      />
    </div>
  );
};