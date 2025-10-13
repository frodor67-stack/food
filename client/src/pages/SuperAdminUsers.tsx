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
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { LogOut, UserPlus, Pencil, Trash2, Users, Shield } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const roleTranslation: Record<string, string> = {
  user: "Сотрудник",
  admin: "Администратор",
  operator: "Оператор",
  superadmin: "СуперАдмин"
};

const roleColors: Record<string, string> = {
  user: "bg-blue-100 text-blue-800",
  admin: "bg-red-100 text-red-800",
  operator: "bg-green-100 text-green-800",
  superadmin: "bg-purple-100 text-purple-800"
};

const userFormSchema = z.object({
  username: z.string().min(1, "Введите имя пользователя"),
  password: z.string().min(6, "Пароль должен быть не менее 6 символов"),
  role: z.enum(["user", "admin", "operator", "superadmin"]),
  fullName: z.string().optional(),
  employeeId: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  organizationId: z.coerce.number().optional().nullable(),
  pickupLocationId: z.coerce.number().optional().nullable(),
});

type UserFormData = z.infer<typeof userFormSchema>;

export default function SuperAdminUsers() {
  const { user, logout } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<"user" | "operator" | "admin" | "superadmin">("user");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);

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

  // Обновляем роль в форме при смене активной вкладки
  useEffect(() => {
    form.setValue("role", activeTab);
  }, [activeTab, form]);

  // Получаем всех пользователей
  const { data: users, isLoading } = useQuery<any[]>({
    queryKey: ["/api/superadmin/users"],
  });

  // Получаем организации для выбора
  const { data: organizations } = useQuery({
    queryKey: ["/api/organizations"],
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

  const handleDeleteUser = () => {
    if (selectedUserId) {
      deleteMutation.mutate(selectedUserId);
    }
  };

  const openDeleteDialog = (userId: number) => {
    setSelectedUserId(userId);
    setIsDeleteDialogOpen(true);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-purple-600 rounded-full flex items-center justify-center">
                <Shield className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Панель СуперАдмина</h1>
                <p className="text-sm text-gray-600 mt-1">{user.fullName || user.username}</p>
              </div>
            </div>
            <Button
              onClick={handleLogout}
              variant="outline"
              className="text-gray-700 border-gray-300"
              data-testid="button-logout"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Выход
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <CardTitle className="text-xl font-semibold flex items-center gap-2">
                <Users className="w-5 h-5" />
                Управление пользователями
              </CardTitle>
              
              <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-purple-600 hover:bg-purple-700 text-white" data-testid="button-create-user">
                    <UserPlus className="w-4 h-4 mr-2" />
                    Добавить пользователя
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-md">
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
                      <Label htmlFor="employeeId">Табельный номер</Label>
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
            <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as "user" | "operator" | "admin" | "superadmin")}>
              <TabsList className="grid w-full grid-cols-4 mb-6">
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
              </TabsList>

              {["user", "operator", "admin", "superadmin"].map((role) => {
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
                              <TableHead>Табельный №</TableHead>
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

        {/* Delete Confirmation Dialog */}
        <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Подтверждение удаления</DialogTitle>
              <DialogDescription>
                Вы действительно хотите удалить этого пользователя? Это действие нельзя отменить.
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
      </main>
    </div>
  );
}
