import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { LogOut, UserPlus, Pencil, Trash2, Users, Shield, Mail, FileText, Settings, Database, Upload, Download, QrCode, RefreshCw, History } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLanguage } from '@/context/LanguageContext';
import { PrintQRCodes } from '@/components/PrintQRCodes';
import { LoadingDialog } from "@/components/LoadingDialog";

const roleTranslation: Record<string, string> = {
  user: "Сотрудник",
  admin: "Администратор",
  operator: "Оператор",
  superadmin: "СуперАдмин",
  supplier: "Поставщик",
  accountant: "Бухгалтер"
};

const roleColors: Record<string, string> = {
  user: "bg-blue-100 text-blue-800",
  admin: "bg-red-100 text-red-800",
  operator: "bg-green-100 text-green-800",
  superadmin: "bg-purple-100 text-purple-800",
  supplier: "bg-orange-100 text-orange-800",
  accountant: "bg-teal-100 text-teal-800"
};

const userFormSchema = z.object({
  username: z.string().min(1, "Введите имя пользователя"),
  password: z.string().min(6, "Пароль должен быть не менее 6 символов"),
  role: z.enum(["user", "admin", "operator", "superadmin", "supplier", "accountant"]),
  fullName: z.string().optional(),
  employeeId: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  organizationId: z.coerce.number().optional().nullable(),
  pickupLocationId: z.coerce.number().optional().nullable(),
  allowedMealTypes: z.array(z.string()).optional(),
  allowedLocationIds: z.array(z.number()).optional(),
  allowedOrganizationIds: z.array(z.number()).optional(),
  allowedPickupLocationIds: z.array(z.number()).optional(),
  supplierReportFormat: z.enum(["detailed", "summary"]).optional(),
  adminPermissions: z.array(z.string()).optional(),
});

type UserFormData = z.infer<typeof userFormSchema>;

export default function SuperAdminUsers() {
  const { user, logout } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<"user" | "operator" | "admin" | "superadmin" | "supplier" | "accountant">("user");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [editingUser, setEditingUser] = useState<any | null>(null);
  const [isPrintQRDialogOpen, setIsPrintQRDialogOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  // Если пользователь не СуперАдмин, перенаправляем
  useEffect(() => {
    if (!user || user.role !== "superadmin") {
      setLocation("/superadmin/login");
    }
  }, [user, setLocation]);

  // Пока проверяем роль, не рендерим контент
  if (!user || user.role !== "superadmin") {
    return null;
  }

  const form = useForm<UserFormData>({
    resolver: zodResolver(userFormSchema),
    defaultValues: {
      username: "",
      password: "",
      role: activeTab,
      fullName: "",
      employeeId: "",
      email: "",
    },
  });

  const editFormSchema = z.object({
    username: z.string().min(1, "Введите имя пользователя"),
    password: z.string().min(6, "Пароль должен быть не менее 6 символов").optional().or(z.literal("")),
    role: z.enum(["user", "admin", "operator", "superadmin", "supplier", "accountant"]),
    fullName: z.string().optional(),
    employeeId: z.string().optional(),
    email: z.string().email().optional().or(z.literal("")),
    organizationId: z.coerce.number().optional().nullable(),
    pickupLocationId: z.coerce.number().optional().nullable(),
    allowedMealTypes: z.array(z.string()).optional(),
    allowedLocationIds: z.array(z.number()).optional(),
    allowedOrganizationIds: z.array(z.number()).optional(),
    allowedPickupLocationIds: z.array(z.number()).optional(),
    supplierReportFormat: z.enum(["detailed", "summary"]).optional(),
    adminPermissions: z.array(z.string()).optional(),
  });

  const editForm = useForm<z.infer<typeof editFormSchema>>({
    resolver: zodResolver(editFormSchema),
    defaultValues: {
      username: "",
      password: "",
      role: "user",
      fullName: "",
      employeeId: "",
      email: "",
      organizationId: null,
      pickupLocationId: null,
      allowedMealTypes: [],
      allowedLocationIds: [],
      allowedOrganizationIds: [],
      allowedPickupLocationIds: [],
      adminPermissions: [],
    },
  });

  // Обновляем роль в форме при смене активной вкладки
  useEffect(() => {
    form.setValue("role", activeTab);
  }, [activeTab, form]);

  // Сбрасываем место выдачи при изменении организации в форме редактирования
  useEffect(() => {
    const subscription = editForm.watch((value, { name }) => {
      if (name === "organizationId") {
        editForm.setValue("pickupLocationId", null);
      }
    });
    return () => subscription.unsubscribe();
  }, [editForm]);

  // Получаем всех пользователей
  const { data: users, isLoading } = useQuery<any[]>({
    queryKey: ["/api/superadmin/users"],
  });

  // Получаем организации для выбора
  const { data: organizations } = useQuery<any[]>({
    queryKey: ["/api/organizations"],
  });

  // Получаем места выдачи для выбора
  const { data: pickupLocations } = useQuery({
    queryKey: ["/api/pickup-locations"],
  });

  // Получаем местоположения для выбора
  const { data: locations } = useQuery({
    queryKey: ["/api/locations"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: UserFormData) => {
      return await apiRequest("/api/superadmin/users", "POST", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/superadmin/users"] });
      toast({
        title: "Пользователь создан",
        description: "Новый пользователь успешно добавлен в систему",
      });
      setIsCreateDialogOpen(false);
      // Сбрасываем форму, но сохраняем роль активной вкладки
      form.reset({
        username: "",
        password: "",
        role: activeTab,
        fullName: "",
        employeeId: "",
        email: "",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка создания",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) => {
      return await apiRequest(`/api/superadmin/users/${id}`, "PUT", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/superadmin/users"] });
      toast({
        title: "Пользователь обновлен",
        description: "Данные пользователя успешно обновлены",
      });
      setIsEditDialogOpen(false);
      setEditingUser(null);
      editForm.reset();
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка обновления",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest(`/api/superadmin/users/${id}`, "DELETE");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/superadmin/users"] });
      toast({
        title: "Пользователь удален",
        description: "Пользователь успешно удален из системы",
      });
      setIsDeleteDialogOpen(false);
      setSelectedUserId(null);
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка удаления",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleLogout = () => {
    logout();
    setLocation("/superadmin/login");
  };

  const handleCreateUser = (data: UserFormData) => {
    createMutation.mutate(data);
  };

  const handleUpdateUser = (data: any) => {
    if (editingUser) {
      // Если пароль не указан, удаляем его из данных
      const updateData = { ...data };
      if (!updateData.password || updateData.password === "") {
        delete updateData.password;
      }
      updateMutation.mutate({ id: editingUser.id, data: updateData });
    }
  };

  const handleDeleteUser = () => {
    if (selectedUserId) {
      deleteMutation.mutate(selectedUserId);
    }
  };

  const openEditDialog = (userData: any) => {
    console.log('[EDIT DIALOG] Opening with user data:', {
      id: userData.id,
      username: userData.username,
      role: userData.role,
      allowedLocationIds: userData.allowedLocationIds,
      allowedMealTypes: userData.allowedMealTypes,
    });

    setEditingUser(userData);

    const formData = {
      username: userData.username || "",
      password: "",
      role: userData.role || "user",
      fullName: userData.fullName || "",
      employeeId: userData.employeeId || "",
      email: userData.email || "",
      organizationId: userData.organizationId || null,
      pickupLocationId: userData.pickupLocationId || null,
      supplierReportFormat: userData.supplierReportFormat || "summary",
      allowedMealTypes: userData.allowedMealTypes || [],
      allowedLocationIds: userData.allowedLocationIds || [],
      allowedOrganizationIds: userData.allowedOrganizationIds || [],
      allowedPickupLocationIds: userData.allowedPickupLocationIds || [],
      adminPermissions: userData.adminPermissions || [],
    };

    console.log('[EDIT DIALOG] Resetting form with:', {
      allowedLocationIds: formData.allowedLocationIds,
      allowedMealTypes: formData.allowedMealTypes,
    });

    editForm.reset(formData);
    setIsEditDialogOpen(true);
  };

  const openDeleteDialog = (userId: number) => {
    setSelectedUserId(userId);
    setIsDeleteDialogOpen(true);
  };

  const handleExportDatabase = async () => {
    setIsExporting(true);
    try {
      const response = await fetch('/api/superadmin/database/export', {
        method: 'GET',
        headers: {
          'x-user-role': user.role,
        },
      });

      if (!response.ok) {
        throw new Error('Ошибка экспорта базы данных');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `database_export_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast({
        title: "База данных экспортирована",
        description: "Файл успешно загружен",
      });
    } catch (error: any) {
      toast({
        title: "Ошибка экспорта",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleImportDatabase = () => {
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = '.json';
    fileInput.onchange = async (e: any) => {
      const file = e.target.files[0];
      if (!file) return;

      setIsImporting(true);
      try {
        const text = await file.text();
        const data = JSON.parse(text);

        const response = await apiRequest('/api/superadmin/database/import', 'POST', data);

        toast({
          title: "База данных импортирована",
          description: response.message || "Импорт завершен успешно",
        });

        // Обновляем данные
        queryClient.invalidateQueries({ queryKey: ["/api/superadmin/users"] });
      } catch (error: any) {
        toast({
          title: "Ошибка импорта",
          description: error.message,
          variant: "destructive",
        });
      } finally {
        setIsImporting(false);
      }
    };
    fileInput.click();
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-white shadow-md border-r border-gray-200 min-h-screen sticky top-0">
        <div className="p-6">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 bg-purple-600 rounded-full flex items-center justify-center">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">{t('superAdminPanel')}</h2>
              <p className="text-xs text-gray-500">{user.fullName || user.username}</p>
            </div>
          </div>

          <nav className="space-y-2">
            <button
              onClick={() => setLocation("/superadmin/settings")}
              className="w-full flex items-center gap-3 px-4 py-3 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              data-testid="link-settings"
            >
              <Settings className="h-5 w-5" />
              <span>Общие настройки</span>
            </button>

            <button
              onClick={() => setLocation("/superadmin/users")}
              className="w-full flex items-center gap-3 px-4 py-3 bg-purple-50 text-purple-700 rounded-lg font-medium transition-colors"
              data-testid="link-users"
            >
              <Users className="h-5 w-5" />
              <span>{t('users')}</span>
            </button>

            <button
              onClick={() => setLocation("/superadmin/smtp")}
              className="w-full flex items-center gap-3 px-4 py-3 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              data-testid="link-smtp"
            >
              <Settings className="h-5 w-5" />
              <span>SMTP {t('emailSettings')}</span>
            </button>

            <button
              onClick={() => setLocation("/superadmin/email-recipients")}
              className="w-full flex items-center gap-3 px-4 py-3 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              data-testid="link-email-recipients"
            >
              <Mail className="h-5 w-5" />
              <span>Email Получатели</span>
            </button>

            <button
              onClick={() => setLocation("/superadmin/audit-logs")}
              className="w-full flex items-center gap-3 px-4 py-3 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              data-testid="link-audit-logs"
            >
              <FileText className="h-5 w-5" />
              <span>{t('auditLogs')}</span>
            </button>

            <button
              onClick={() => setLocation("/superadmin/ftp-sync")}
              className="w-full flex items-center gap-3 px-4 py-3 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              data-testid="link-ftp-sync"
            >
              <RefreshCw className="h-5 w-5" />
              <span>{t('ftpSync.title')}</span>
            </button>

            <button
              onClick={() => setLocation("/superadmin/sync-history")}
              className="w-full flex items-center gap-3 px-4 py-3 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              data-testid="link-sync-history"
            >
              <History className="h-5 w-5" />
              <span>{t('ftpSync.syncHistory')}</span>
            </button>
          </nav>

          <div className="mt-8 pt-6 border-t border-gray-200">
            <h3 className="text-xs font-semibold text-gray-500 uppercase mb-3 px-4">База данных</h3>
            <div className="space-y-2">
              <button
                onClick={handleExportDatabase}
                className="w-full flex items-center gap-3 px-4 py-3 text-green-700 hover:bg-green-50 rounded-lg transition-colors font-medium"
                data-testid="button-export-db"
              >
                <Download className="h-5 w-5" />
                <span>Экспорт БД</span>
              </button>

              <button
                onClick={handleImportDatabase}
                className="w-full flex items-center gap-3 px-4 py-3 text-blue-700 hover:bg-blue-50 rounded-lg transition-colors font-medium"
                data-testid="button-import-db"
              >
                <Upload className="h-5 w-5" />
                <span>Импорт БД</span>
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1">
        {/* Top Bar */}
        <div className="bg-white border-b border-gray-200 px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Управление пользователями</h1>
              <p className="text-sm text-gray-600 mt-1">Создание, редактирование и управление пользователями системы</p>
            </div>
            <Button
              onClick={handleLogout}
              variant="outline"
              className="text-gray-700 border-gray-300"
              data-testid="button-logout"
            >
              <LogOut className="w-4 h-4 mr-2" />
              {t('common.logout')}
            </Button>
          </div>
        </div>

        {/* Content Area */}
        <div className="p-8">
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <CardTitle className="text-xl font-semibold flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  Управление пользователями
                  {users && <span className="ml-2 text-purple-600 font-semibold">• Всего: {users.length}</span>}
                </CardTitle>

                <Button
                  onClick={() => setIsPrintQRDialogOpen(true)}
                  variant="outline"
                  className="mr-2"
                  data-testid="button-print-qr-codes"
                >
                  <QrCode className="w-4 h-4 mr-2" />
                  {t('qr.printQRCodes')}
                </Button>

                <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
                  <DialogTrigger asChild>
                    <Button className="bg-purple-600 hover:bg-purple-700 text-white" data-testid="button-create-user">
                      <UserPlus className="w-4 h-4 mr-2" />
                      Добавить пользователя
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle>Создать нового пользователя</DialogTitle>
                      <DialogDescription>
                        Заполните данные для создания нового пользователя в системе
                      </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={form.handleSubmit(handleCreateUser)} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="username">Имя пользователя*</Label>
                        <Input
                          id="username"
                          {...form.register("username")}
                          data-testid="input-username"
                        />
                        {form.formState.errors.username && (
                          <p className="text-sm text-red-600">{form.formState.errors.username.message}</p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="password">Пароль*</Label>
                        <Input
                          id="password"
                          type="password"
                          {...form.register("password")}
                          data-testid="input-password"
                        />
                        {form.formState.errors.password && (
                          <p className="text-sm text-red-600">{form.formState.errors.password.message}</p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="role">Роль*</Label>
                        <Select
                          value={form.watch("role")}
                          onValueChange={(value) => form.setValue("role", value as any)}
                          disabled
                        >
                          <SelectTrigger data-testid="select-role">
                            <SelectValue placeholder={roleTranslation[activeTab]} />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="user">Сотрудник</SelectItem>
                            <SelectItem value="operator">Оператор</SelectItem>
                            <SelectItem value="admin">Администратор</SelectItem>
                            <SelectItem value="superadmin">СуперАдмин</SelectItem>
                            <SelectItem value="supplier">Поставщик</SelectItem>
                            <SelectItem value="accountant">Бухгалтер</SelectItem>
                          </SelectContent>
                        </Select>
                        <p className="text-xs text-gray-500">
                          Роль определяется выбранной вкладкой
                        </p>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="fullName">Полное имя</Label>
                        <Input
                          id="fullName"
                          {...form.register("fullName")}
                          data-testid="input-fullname"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="employeeId">КодФизЛица</Label>
                        <Input
                          id="employeeId"
                          {...form.register("employeeId")}
                          data-testid="input-employee-id"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="email">Email</Label>
                        <Input
                          id="email"
                          type="email"
                          {...form.register("email")}
                          data-testid="input-email"
                        />
                      </div>

                      {/* Admin Permissions */}
                      {form.watch("role") === "admin" && (
                        <div className="space-y-3 p-4 bg-red-50 rounded-lg border border-red-200">
                          <h4 className="font-semibold text-sm text-red-900">Права администратора</h4>
                          <p className="text-xs text-gray-600 mb-2">Выберите разделы, к которым у администратора будет доступ</p>

                          <div className="space-y-2">
                            {[
                              { id: 'orders', label: 'Заказы' },
                              { id: 'users', label: 'Пользователи' },
                              { id: 'organizations', label: 'Полный доступ к организациям', description: 'Включает все права ниже' },
                              { id: 'organizations_view', label: 'Просмотр организаций', description: 'Разрешает просмотр списка для отчетов' },
                              { id: 'organizations_manage', label: 'Управление организациями', description: 'Создание, редактирование, удаление' },
                              { id: 'locations_manage', label: 'Управление локациями', description: 'Управление местами и точками выдачи' },
                              { id: 'reports', label: 'Отчеты' },
                              { id: 'delete_users', label: 'Удаление пользователей', description: 'Требует доступ к разделу "Пользователи"' }
                            ].map((perm) => (
                              <div key={perm.id} className="flex items-start space-x-2">
                                <Checkbox
                                  id={`create-admin-perm-${perm.id}`}
                                  checked={form.watch("adminPermissions")?.includes(perm.id)}
                                  onCheckedChange={(checked) => {
                                    const current = form.watch("adminPermissions") || [];
                                    if (checked) {
                                      form.setValue("adminPermissions", [...current, perm.id]);
                                    } else {
                                      form.setValue("adminPermissions", current.filter(p => p !== perm.id));
                                    }
                                  }}
                                />
                                <div>
                                  <Label htmlFor={`create-admin-perm-${perm.id}`} className="text-sm font-normal cursor-pointer block">
                                    {perm.label}
                                  </Label>
                                  {perm.description && (
                                    <p className="text-xs text-gray-500">{perm.description}</p>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Accountant Restrictions */}
                      {form.watch("role") === "accountant" && (
                        <div className="space-y-3 p-4 bg-teal-50 rounded-lg border border-teal-200">
                          <h4 className="font-semibold text-sm text-teal-900">Ограничения доступа бухгалтера</h4>

                          <div className="space-y-2">
                            <Label className="text-sm font-medium">Организации</Label>
                            <p className="text-xs text-gray-600">
                              Бухгалтер сможет формировать отчеты только по выбранным организациям
                            </p>
                            <div className="space-y-2 max-h-40 overflow-y-auto">
                              {Array.isArray(organizations) && organizations.map((org: any) => (
                                <div key={org.id} className="flex items-center space-x-2">
                                  <Checkbox
                                    id={`create-accountant-org-${org.id}`}
                                    checked={form.watch("allowedOrganizationIds")?.includes(org.id)}
                                    onCheckedChange={(checked) => {
                                      const current = form.watch("allowedOrganizationIds") || [];
                                      if (checked) {
                                        form.setValue("allowedOrganizationIds", [...current, org.id]);
                                      } else {
                                        form.setValue("allowedOrganizationIds", current.filter(id => id !== org.id));
                                      }
                                    }}
                                    data-testid={`checkbox-create-accountant-org-${org.id}`}
                                  />
                                  <Label htmlFor={`create-accountant-org-${org.id}`} className="text-sm font-normal cursor-pointer">
                                    {org.name}
                                  </Label>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                      <DialogFooter>
                        <Button
                          type="submit"
                          disabled={createMutation.isPending}
                          className="bg-purple-600 hover:bg-purple-700"
                          data-testid="button-submit"
                        >
                          {createMutation.isPending ? "Создание..." : "Создать"}
                        </Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>

            <CardContent>
              <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as "user" | "operator" | "admin" | "superadmin" | "supplier" | "accountant")}>
                <TabsList className="grid w-full grid-cols-6 mb-6">
                  <TabsTrigger value="user" data-testid="tab-employees">
                    Сотрудники
                  </TabsTrigger>
                  <TabsTrigger value="operator" data-testid="tab-operators">
                    Операторы
                  </TabsTrigger>
                  <TabsTrigger value="admin" data-testid="tab-admins">
                    Администраторы
                  </TabsTrigger>
                  <TabsTrigger value="superadmin" data-testid="tab-superadmins">
                    СуперАдмины
                  </TabsTrigger>
                  <TabsTrigger value="supplier" data-testid="tab-suppliers">
                    Поставщики
                  </TabsTrigger>
                  <TabsTrigger value="accountant" data-testid="tab-accountants">
                    Бухгалтеры
                  </TabsTrigger>
                </TabsList>

                {["user", "operator", "admin", "superadmin", "supplier", "accountant"].map((role) => {
                  const filteredUsers = users?.filter((u: any) => u.role === role) || [];

                  return (
                    <TabsContent key={role} value={role}>
                      {isLoading ? (
                        <div className="space-y-3">
                          {[...Array(5)].map((_, i) => (
                            <Skeleton key={i} className="h-16 w-full" />
                          ))}
                        </div>
                      ) : filteredUsers.length > 0 ? (
                        <div className="overflow-x-auto">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>ID</TableHead>
                                <TableHead>Имя пользователя</TableHead>
                                <TableHead>Полное имя</TableHead>
                                <TableHead>Организация</TableHead>
                                <TableHead>КодФизЛица</TableHead>
                                <TableHead>Действия</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {filteredUsers.map((u: any) => (
                                <TableRow key={u.id} data-testid={`row-user-${u.id}`}>
                                  <TableCell className="font-medium">#{u.id}</TableCell>
                                  <TableCell>{u.username}</TableCell>
                                  <TableCell>{u.fullName || "—"}</TableCell>
                                  <TableCell>{u.organizationName || "—"}</TableCell>
                                  <TableCell>{u.employeeId || "—"}</TableCell>
                                  <TableCell>
                                    <div className="flex gap-2">
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => openEditDialog(u)}
                                        className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                                        data-testid={`button-edit-${u.id}`}
                                      >
                                        <Pencil className="w-4 h-4" />
                                      </Button>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => openDeleteDialog(u.id)}
                                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                        data-testid={`button-delete-${u.id}`}
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </Button>
                                    </div>
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      ) : (
                        <div className="text-center py-12">
                          <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                          <p className="text-gray-500 text-lg">
                            Нет пользователей с ролью "{roleTranslation[role]}"
                          </p>
                        </div>
                      )}
                    </TabsContent>
                  );
                })}
              </Tabs>
            </CardContent>
          </Card>

          {/* Edit User Dialog */}
          <Dialog
            key={editingUser?.id || 'new'}
            open={isEditDialogOpen}
            onOpenChange={setIsEditDialogOpen}
          >
            <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Редактировать пользователя</DialogTitle>
                <DialogDescription>
                  Измените данные пользователя. Оставьте пароль пустым, чтобы не менять его.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={editForm.handleSubmit(handleUpdateUser)} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-username">Имя пользователя*</Label>
                  <Input
                    id="edit-username"
                    {...editForm.register("username")}
                    data-testid="input-edit-username"
                  />
                  {editForm.formState.errors.username && (
                    <p className="text-sm text-red-600">{editForm.formState.errors.username.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-password">Новый пароль (оставьте пустым, чтобы не менять)</Label>
                  <Input
                    id="edit-password"
                    type="password"
                    {...editForm.register("password")}
                    data-testid="input-edit-password"
                  />
                  {editForm.formState.errors.password && (
                    <p className="text-sm text-red-600">{editForm.formState.errors.password.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-role">Роль*</Label>
                  <Select
                    value={editForm.watch("role")}
                    onValueChange={(value) => editForm.setValue("role", value as any)}
                  >
                    <SelectTrigger data-testid="select-edit-role">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="user">Сотрудник</SelectItem>
                      <SelectItem value="operator">Оператор</SelectItem>
                      <SelectItem value="admin">Администратор</SelectItem>
                      <SelectItem value="superadmin">СуперАдмин</SelectItem>
                      <SelectItem value="supplier">Поставщик</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-fullName">Полное имя</Label>
                  <Input
                    id="edit-fullName"
                    {...editForm.register("fullName")}
                    data-testid="input-edit-fullname"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-employeeId">КодФизЛица</Label>
                  <Input
                    id="edit-employeeId"
                    {...editForm.register("employeeId")}
                    data-testid="input-edit-employee-id"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-email">Email</Label>
                  <Input
                    id="edit-email"
                    type="email"
                    {...editForm.register("email")}
                    data-testid="input-edit-email"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-organizationId">Организация</Label>
                  <Select
                    value={editForm.watch("organizationId")?.toString() || "none"}
                    onValueChange={(value) => editForm.setValue("organizationId", value === "none" ? null : parseInt(value))}
                  >
                    <SelectTrigger data-testid="select-edit-organization">
                      <SelectValue placeholder="Выберите организацию" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Без организации</SelectItem>
                      {Array.isArray(organizations) && organizations.map((org: any) => (
                        <SelectItem key={org.id} value={org.id.toString()}>
                          {org.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-pickupLocationId">Место выдачи</Label>
                  <Select
                    value={editForm.watch("pickupLocationId")?.toString() || "none"}
                    onValueChange={(value) => editForm.setValue("pickupLocationId", value === "none" ? null : parseInt(value))}
                    disabled={!editForm.watch("organizationId")}
                  >
                    <SelectTrigger data-testid="select-edit-pickup-location">
                      <SelectValue placeholder="Выберите место выдачи" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Без места выдачи</SelectItem>
                      {editForm.watch("organizationId") && Array.isArray(organizations) && organizations.find((o: any) => o.id === editForm.watch("organizationId"))?.locations?.map((loc: any, idx: number) => (
                        <SelectItem key={idx} value={idx.toString()}>
                          {loc}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Admin Permissions */}
                {editForm.watch("role") === "admin" && (
                  <div className="space-y-3 p-4 bg-red-50 rounded-lg border border-red-200">
                    <h4 className="font-semibold text-sm text-red-900">Права администратора</h4>
                    <p className="text-xs text-gray-600 mb-2">Выберите разделы, к которым у администратора будет доступ</p>

                    <div className="space-y-2">
                      {[
                        { id: 'orders', label: 'Заказы' },
                        { id: 'users', label: 'Пользователи' },
                        { id: 'organizations', label: 'Организации' },
                        { id: 'reports', label: 'Отчеты' },
                        { id: 'delete_users', label: 'Удаление пользователей', description: 'Требует доступ к разделу "Пользователи"' }
                      ].map((perm) => (
                        <div key={perm.id} className="flex items-start space-x-2">
                          <Checkbox
                            id={`edit-admin-perm-${perm.id}`}
                            checked={editForm.watch("adminPermissions")?.includes(perm.id)}
                            onCheckedChange={(checked) => {
                              const current = editForm.watch("adminPermissions") || [];
                              if (checked) {
                                editForm.setValue("adminPermissions", [...current, perm.id]);
                              } else {
                                editForm.setValue("adminPermissions", current.filter(p => p !== perm.id));
                              }
                            }}
                          />
                          <div>
                            <Label htmlFor={`edit-admin-perm-${perm.id}`} className="text-sm font-normal cursor-pointer block">
                              {perm.label}
                            </Label>
                            {perm.description && (
                              <p className="text-xs text-gray-500">{perm.description}</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Operator Settings */}
                {editForm.watch("role") === "operator" && (
                  <>
                    <div className="space-y-3 p-4 bg-green-50 rounded-lg border border-green-200">
                      <h4 className="font-semibold text-sm text-green-900">Настройки оператора</h4>

                      <div className="space-y-2">
                        <Label className="text-sm font-medium">Типы заказов</Label>
                        <div className="space-y-2">
                          {[
                            { value: 'breakfast', label: t('order.breakfast') },
                            { value: 'lunch', label: t('order.lunch') },
                            { value: 'dinner', label: t('order.dinner') },
                            { value: 'night', label: t('order.nightShift') },
                          ].map((mealType) => (
                            <div key={mealType.value} className="flex items-center space-x-2">
                              <Checkbox
                                id={`edit-operator-meal-${mealType.value}`}
                                checked={editForm.watch("allowedMealTypes")?.includes(mealType.value)}
                                onCheckedChange={(checked) => {
                                  const current = editForm.watch("allowedMealTypes") || [];
                                  if (checked) {
                                    editForm.setValue("allowedMealTypes", [...current, mealType.value]);
                                  } else {
                                    editForm.setValue("allowedMealTypes", current.filter(t => t !== mealType.value));
                                  }
                                }}
                                data-testid={`checkbox-edit-operator-meal-${mealType.value}`}
                              />
                              <Label htmlFor={`edit-operator-meal-${mealType.value}`} className="text-sm font-normal cursor-pointer">
                                {mealType.label}
                              </Label>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-sm font-medium">Местоположения</Label>
                        <div className="space-y-2 max-h-40 overflow-y-auto">
                          {Array.isArray(locations) && locations.filter((loc: any) => loc.active).map((loc: any) => (
                            <div key={loc.id} className="flex items-center space-x-2">
                              <Checkbox
                                id={`edit-operator-location-${loc.id}`}
                                checked={editForm.watch("allowedLocationIds")?.includes(loc.id)}
                                onCheckedChange={(checked) => {
                                  const current = editForm.watch("allowedLocationIds") || [];
                                  if (checked) {
                                    editForm.setValue("allowedLocationIds", [...current, loc.id]);
                                  } else {
                                    editForm.setValue("allowedLocationIds", current.filter(id => id !== loc.id));
                                  }
                                }}
                                data-testid={`checkbox-edit-operator-location-${loc.id}`}
                              />
                              <Label htmlFor={`edit-operator-location-${loc.id}`} className="text-sm font-normal cursor-pointer">
                                {loc.name}
                              </Label>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-sm font-medium">Места выдачи</Label>
                        <div className="space-y-2 max-h-40 overflow-y-auto">
                          {Array.isArray(pickupLocations) && pickupLocations.map((loc: any) => (
                            <div key={loc.id} className="flex items-center space-x-2">
                              <Checkbox
                                id={`edit-operator-loc-${loc.id}`}
                                checked={editForm.watch("allowedPickupLocationIds")?.includes(loc.id)}
                                onCheckedChange={(checked) => {
                                  const current = editForm.watch("allowedPickupLocationIds") || [];
                                  if (checked) {
                                    editForm.setValue("allowedPickupLocationIds", [...current, loc.id]);
                                  } else {
                                    editForm.setValue("allowedPickupLocationIds", current.filter(id => id !== loc.id));
                                  }
                                }}
                                data-testid={`checkbox-edit-operator-loc-${loc.id}`}
                              />
                              <Label htmlFor={`edit-operator-loc-${loc.id}`} className="text-sm font-normal cursor-pointer">
                                {loc.name}
                              </Label>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {/* Supplier Restrictions */}
                {editForm.watch("role") === "supplier" && (
                  <>
                    <div className="space-y-3 p-4 bg-orange-50 rounded-lg border border-orange-200">
                      <h4 className="font-semibold text-sm text-orange-900">Ограничения доступа поставщика</h4>

                      <div className="space-y-2">
                        <Label className="text-sm font-medium">Типы заказов</Label>
                        <div className="space-y-2">
                          {[
                            { value: 'breakfast', label: t('order.breakfast') },
                            { value: 'lunch', label: t('order.lunch') },
                            { value: 'dinner', label: t('order.dinner') },
                            { value: 'night', label: t('order.nightShift') },
                          ].map((mealType) => (
                            <div key={mealType.value} className="flex items-center space-x-2">
                              <Checkbox
                                id={`edit-meal-${mealType.value}`}
                                checked={editForm.watch("allowedMealTypes")?.includes(mealType.value)}
                                onCheckedChange={(checked) => {
                                  const current = editForm.watch("allowedMealTypes") || [];
                                  if (checked) {
                                    editForm.setValue("allowedMealTypes", [...current, mealType.value]);
                                  } else {
                                    editForm.setValue("allowedMealTypes", current.filter(t => t !== mealType.value));
                                  }
                                }}
                                data-testid={`checkbox-edit-meal-${mealType.value}`}
                              />
                              <Label htmlFor={`edit-meal-${mealType.value}`} className="text-sm font-normal cursor-pointer">
                                {mealType.label}
                              </Label>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-sm font-medium">Организации</Label>
                        <div className="space-y-2 max-h-40 overflow-y-auto">
                          {Array.isArray(organizations) && organizations.map((org: any) => (
                            <div key={org.id} className="flex items-center space-x-2">
                              <Checkbox
                                id={`edit-org-${org.id}`}
                                checked={editForm.watch("allowedOrganizationIds")?.includes(org.id)}
                                onCheckedChange={(checked) => {
                                  const current = editForm.watch("allowedOrganizationIds") || [];
                                  if (checked) {
                                    editForm.setValue("allowedOrganizationIds", [...current, org.id]);
                                  } else {
                                    editForm.setValue("allowedOrganizationIds", current.filter(id => id !== org.id));
                                  }
                                }}
                                data-testid={`checkbox-edit-org-${org.id}`}
                              />
                              <Label htmlFor={`edit-org-${org.id}`} className="text-sm font-normal cursor-pointer">
                                {org.name}
                              </Label>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-sm font-medium">Места выдачи</Label>
                        <div className="space-y-2 max-h-40 overflow-y-auto">
                          {Array.isArray(pickupLocations) && pickupLocations.map((loc: any) => (
                            <div key={loc.id} className="flex items-center space-x-2">
                              <Checkbox
                                id={`edit-loc-${loc.id}`}
                                checked={editForm.watch("allowedPickupLocationIds")?.includes(loc.id)}
                                onCheckedChange={(checked) => {
                                  const current = editForm.watch("allowedPickupLocationIds") || [];
                                  if (checked) {
                                    editForm.setValue("allowedPickupLocationIds", [...current, loc.id]);
                                  } else {
                                    editForm.setValue("allowedPickupLocationIds", current.filter(id => id !== loc.id));
                                  }
                                }}
                                data-testid={`checkbox-edit-loc-${loc.id}`}
                              />
                              <Label htmlFor={`edit-loc-${loc.id}`} className="text-sm font-normal cursor-pointer">
                                {loc.name}
                              </Label>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-sm font-medium">Формат отчета</Label>
                        <Select
                          value={editForm.watch("supplierReportFormat") || "summary"}
                          onValueChange={(value: "detailed" | "summary") => editForm.setValue("supplierReportFormat", value)}
                        >
                          <SelectTrigger data-testid="select-edit-supplier-report-format">
                            <SelectValue placeholder="Выберите формат отчета" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="detailed">Детальный отчет</SelectItem>
                            <SelectItem value="summary">Сводный отчет</SelectItem>
                          </SelectContent>
                        </Select>
                        <p className="text-xs text-gray-600">
                          Какой формат отчета будет доступен этому поставщику
                        </p>
                      </div>
                    </div>
                  </>
                )}

                {/* Accountant Restrictions */}
                {editForm.watch("role") === "accountant" && (
                  <>
                    <div className="space-y-3 p-4 bg-teal-50 rounded-lg border border-teal-200">
                      <h4 className="font-semibold text-sm text-teal-900">Ограничения доступа бухгалтера</h4>

                      <div className="space-y-2">
                        <Label className="text-sm font-medium">Организации</Label>
                        <p className="text-xs text-gray-600">
                          Бухгалтер сможет формировать отчеты только по выбранным организациям
                        </p>
                        <div className="space-y-2 max-h-40 overflow-y-auto">
                          {Array.isArray(organizations) && organizations.map((org: any) => (
                            <div key={org.id} className="flex items-center space-x-2">
                              <Checkbox
                                id={`edit-accountant-org-${org.id}`}
                                checked={editForm.watch("allowedOrganizationIds")?.includes(org.id)}
                                onCheckedChange={(checked) => {
                                  const current = editForm.watch("allowedOrganizationIds") || [];
                                  if (checked) {
                                    editForm.setValue("allowedOrganizationIds", [...current, org.id]);
                                  } else {
                                    editForm.setValue("allowedOrganizationIds", current.filter(id => id !== org.id));
                                  }
                                }}
                                data-testid={`checkbox-edit-accountant-org-${org.id}`}
                              />
                              <Label htmlFor={`edit-accountant-org-${org.id}`} className="text-sm font-normal cursor-pointer">
                                {org.name}
                              </Label>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </>
                )}

                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsEditDialogOpen(false)}
                    data-testid="button-cancel-edit"
                  >
                    Отмена
                  </Button>
                  <Button
                    type="submit"
                    disabled={updateMutation.isPending}
                    className="bg-purple-600 hover:bg-purple-700"
                    data-testid="button-submit-edit"
                  >
                    {updateMutation.isPending ? "Сохранение..." : "Сохранить"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>

          {/* Delete Confirmation Dialog */}
          <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Подтверждение удаления</DialogTitle>
                <DialogDescription>
                  Вы действительно хотите удалить этого пользователя? (Пользователи с заказами не могут быть удалены).
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setIsDeleteDialogOpen(false)}
                  data-testid="button-cancel-delete"
                >
                  Отмена
                </Button>
                <Button
                  variant="destructive"
                  onClick={handleDeleteUser}
                  disabled={deleteMutation.isPending}
                  data-testid="button-confirm-delete"
                >
                  {deleteMutation.isPending ? "Удаление..." : "Удалить"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Print QR Codes Dialog */}
          <PrintQRCodes
            users={users || []}
            organizations={organizations || []}
            open={isPrintQRDialogOpen}
            onOpenChange={setIsPrintQRDialogOpen}
          />

          <LoadingDialog
            open={isExporting}
            title={t('backup.exporting')}
            description={t('backup.exportingDesc')}
          />

          <LoadingDialog
            open={isImporting}
            title={t('backup.importing')}
            description={t('backup.importingDesc')}
          />
        </div>
      </main>
    </div>
  );
}
