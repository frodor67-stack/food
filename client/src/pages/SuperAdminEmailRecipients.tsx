import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { LogOut, UserPlus, Pencil, Trash2, Mail, Settings, Users, Shield, FileText, RefreshCw, History } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLanguage } from '@/context/LanguageContext';

const recipientFormSchema = z.object({
  email: z.string().email("Введите корректный email"),
  name: z.string().min(1, "Введите имя получателя"),
  reportTypes: z.array(z.string()).min(1, "Выберите хотя бы один тип отчета"),
  scheduleTime: z.string().regex(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/, "Формат: HH:MM"),
  active: z.boolean(),
});

type RecipientFormData = z.infer<typeof recipientFormSchema>;

const reportTypeLabels: Record<string, string> = {
  daily: "Ежедневный",
  weekly: "Еженедельный",
  monthly: "Ежемесячный",
};

export default function SuperAdminEmailRecipients() {
  const { user, logout } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { t } = useLanguage();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedRecipientId, setSelectedRecipientId] = useState<number | null>(null);

  useEffect(() => {
    if (!user || user.role !== "superadmin") {
      setLocation("/superadmin/login");
    }
  }, [user, setLocation]);

  if (!user || user.role !== "superadmin") {
    return null;
  }

  const { data: recipients, isLoading } = useQuery<any[]>({
    queryKey: ["/api/superadmin/email-recipients"],
  });

  const createForm = useForm<RecipientFormData>({
    resolver: zodResolver(recipientFormSchema),
    defaultValues: {
      email: "",
      name: "",
      reportTypes: [],
      scheduleTime: "09:00",
      active: true,
    },
  });

  const editForm = useForm<RecipientFormData>({
    resolver: zodResolver(recipientFormSchema),
    defaultValues: {
      email: "",
      name: "",
      reportTypes: [],
      scheduleTime: "09:00",
      active: true,
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: RecipientFormData) => {
      return await apiRequest("/api/superadmin/email-recipients", "POST", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/superadmin/email-recipients"] });
      toast({
        title: t('success'),
        description: "Получатель добавлен успешно",
      });
      setIsCreateDialogOpen(false);
      createForm.reset();
    },
    onError: (error: any) => {
      toast({
        title: t('error'),
        description: error.message || "Ошибка создания получателя",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: RecipientFormData }) => {
      return await apiRequest(`/api/superadmin/email-recipients/${id}`, "PUT", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/superadmin/email-recipients"] });
      toast({
        title: t('success'),
        description: "Получатель обновлен успешно",
      });
      setIsEditDialogOpen(false);
      editForm.reset();
    },
    onError: (error: any) => {
      toast({
        title: t('error'),
        description: error.message || "Ошибка обновления получателя",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest(`/api/superadmin/email-recipients/${id}`, "DELETE");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/superadmin/email-recipients"] });
      toast({
        title: t('success'),
        description: "Получатель удален успешно",
      });
      setIsDeleteDialogOpen(false);
      setSelectedRecipientId(null);
    },
    onError: (error: any) => {
      toast({
        title: t('error'),
        description: error.message || "Ошибка удаления получателя",
        variant: "destructive",
      });
    },
  });

  const handleEdit = (recipient: any) => {
    setSelectedRecipientId(recipient.id);
    editForm.reset({
      email: recipient.email,
      name: recipient.name,
      reportTypes: recipient.reportTypes || [],
      scheduleTime: recipient.scheduleTime,
      active: recipient.active,
    });
    setIsEditDialogOpen(true);
  };

  const handleDelete = (id: number) => {
    setSelectedRecipientId(id);
    setIsDeleteDialogOpen(true);
  };

  const onCreateSubmit = (data: RecipientFormData) => {
    createMutation.mutate(data);
  };

  const onEditSubmit = (data: RecipientFormData) => {
    if (selectedRecipientId) {
      updateMutation.mutate({ id: selectedRecipientId, data });
    }
  };

  const handleLogout = () => {
    logout();
    setLocation("/superadmin/login");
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
              className="w-full flex items-center gap-3 px-4 py-3 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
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
              className="w-full flex items-center gap-3 px-4 py-3 bg-purple-50 text-purple-700 rounded-lg font-medium transition-colors"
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
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1">
        {/* Top Bar */}
        <div className="bg-white border-b border-gray-200 px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Получатели Email Отчетов</h1>
              <p className="text-sm text-gray-600 mt-1">Управление списком получателей автоматических email отчетов</p>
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
          <div className="max-w-6xl mx-auto">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle>Список получателей</CardTitle>
                  <Button
                    onClick={() => setIsCreateDialogOpen(true)}
                    data-testid="button-add-recipient"
                  >
                    <UserPlus className="h-4 w-4 mr-2" />
                    Добавить получателя
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="space-y-2">
                    {[1, 2, 3].map((i) => (
                      <Skeleton key={i} className="h-16 w-full" />
                    ))}
                  </div>
                ) : !recipients || recipients.length === 0 ? (
                  <div className="text-center py-12 text-gray-500">
                    <Mail className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>Нет получателей. Добавьте первого получателя.</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Имя</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Типы отчетов</TableHead>
                        <TableHead>Время</TableHead>
                        <TableHead>Статус</TableHead>
                        <TableHead className="text-right">Действия</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {recipients.map((recipient) => (
                        <TableRow key={recipient.id} data-testid={`row-recipient-${recipient.id}`}>
                          <TableCell className="font-medium">{recipient.name}</TableCell>
                          <TableCell>{recipient.email}</TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {recipient.reportTypes?.map((type: string) => (
                                <Badge key={type} variant="secondary">
                                  {reportTypeLabels[type] || type}
                                </Badge>
                              ))}
                            </div>
                          </TableCell>
                          <TableCell>{recipient.scheduleTime}</TableCell>
                          <TableCell>
                            <Badge variant={recipient.active ? "default" : "secondary"}>
                              {recipient.active ? "Активен" : "Неактивен"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleEdit(recipient)}
                                data-testid={`button-edit-recipient-${recipient.id}`}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleDelete(recipient.id)}
                                data-testid={`button-delete-recipient-${recipient.id}`}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>

            {/* Create Dialog */}
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>Добавить получателя</DialogTitle>
                  <DialogDescription>
                    Создайте нового получателя email отчетов
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={createForm.handleSubmit(onCreateSubmit)} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="create-name">Имя *</Label>
                    <Input
                      id="create-name"
                      data-testid="input-create-name"
                      {...createForm.register("name")}
                      placeholder="Иван Иванов"
                    />
                    {createForm.formState.errors.name && (
                      <p className="text-sm text-red-500">{createForm.formState.errors.name.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="create-email">Email *</Label>
                    <Input
                      id="create-email"
                      type="email"
                      data-testid="input-create-email"
                      {...createForm.register("email")}
                      placeholder="ivan@example.com"
                    />
                    {createForm.formState.errors.email && (
                      <p className="text-sm text-red-500">{createForm.formState.errors.email.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label>Типы отчетов *</Label>
                    <div className="space-y-2">
                      {Object.entries(reportTypeLabels).map(([value, label]) => (
                        <div key={value} className="flex items-center space-x-2">
                          <Checkbox
                            id={`create-type-${value}`}
                            checked={createForm.watch("reportTypes")?.includes(value)}
                            onCheckedChange={(checked) => {
                              const current = createForm.getValues("reportTypes") || [];
                              if (checked) {
                                createForm.setValue("reportTypes", [...current, value]);
                              } else {
                                createForm.setValue("reportTypes", current.filter((t) => t !== value));
                              }
                            }}
                            data-testid={`checkbox-create-type-${value}`}
                          />
                          <Label htmlFor={`create-type-${value}`} className="font-normal">
                            {label}
                          </Label>
                        </div>
                      ))}
                    </div>
                    {createForm.formState.errors.reportTypes && (
                      <p className="text-sm text-red-500">{createForm.formState.errors.reportTypes.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="create-time">Время отправки *</Label>
                    <Input
                      id="create-time"
                      type="time"
                      data-testid="input-create-time"
                      {...createForm.register("scheduleTime")}
                    />
                    {createForm.formState.errors.scheduleTime && (
                      <p className="text-sm text-red-500">{createForm.formState.errors.scheduleTime.message}</p>
                    )}
                  </div>

                  <div className="flex items-center space-x-2">
                    <Switch
                      id="create-active"
                      data-testid="switch-create-active"
                      checked={createForm.watch("active")}
                      onCheckedChange={(checked) => createForm.setValue("active", checked)}
                    />
                    <Label htmlFor="create-active">Активен</Label>
                  </div>

                  <DialogFooter>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsCreateDialogOpen(false)}
                      data-testid="button-cancel-create"
                    >
                      Отмена
                    </Button>
                    <Button
                      type="submit"
                      disabled={createMutation.isPending}
                      data-testid="button-submit-create"
                    >
                      {createMutation.isPending ? "Создание..." : "Создать"}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>

            {/* Edit Dialog */}
            <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>Редактировать получателя</DialogTitle>
                  <DialogDescription>
                    Обновите данные получателя email отчетов
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={editForm.handleSubmit(onEditSubmit)} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-name">Имя *</Label>
                    <Input
                      id="edit-name"
                      data-testid="input-edit-name"
                      {...editForm.register("name")}
                    />
                    {editForm.formState.errors.name && (
                      <p className="text-sm text-red-500">{editForm.formState.errors.name.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="edit-email">Email *</Label>
                    <Input
                      id="edit-email"
                      type="email"
                      data-testid="input-edit-email"
                      {...editForm.register("email")}
                    />
                    {editForm.formState.errors.email && (
                      <p className="text-sm text-red-500">{editForm.formState.errors.email.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label>Типы отчетов *</Label>
                    <div className="space-y-2">
                      {Object.entries(reportTypeLabels).map(([value, label]) => (
                        <div key={value} className="flex items-center space-x-2">
                          <Checkbox
                            id={`edit-type-${value}`}
                            checked={editForm.watch("reportTypes")?.includes(value)}
                            onCheckedChange={(checked) => {
                              const current = editForm.getValues("reportTypes") || [];
                              if (checked) {
                                editForm.setValue("reportTypes", [...current, value]);
                              } else {
                                editForm.setValue("reportTypes", current.filter((t) => t !== value));
                              }
                            }}
                            data-testid={`checkbox-edit-type-${value}`}
                          />
                          <Label htmlFor={`edit-type-${value}`} className="font-normal">
                            {label}
                          </Label>
                        </div>
                      ))}
                    </div>
                    {editForm.formState.errors.reportTypes && (
                      <p className="text-sm text-red-500">{editForm.formState.errors.reportTypes.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="edit-time">Время отправки *</Label>
                    <Input
                      id="edit-time"
                      type="time"
                      data-testid="input-edit-time"
                      {...editForm.register("scheduleTime")}
                    />
                    {editForm.formState.errors.scheduleTime && (
                      <p className="text-sm text-red-500">{editForm.formState.errors.scheduleTime.message}</p>
                    )}
                  </div>

                  <div className="flex items-center space-x-2">
                    <Switch
                      id="edit-active"
                      data-testid="switch-edit-active"
                      checked={editForm.watch("active")}
                      onCheckedChange={(checked) => editForm.setValue("active", checked)}
                    />
                    <Label htmlFor="edit-active">Активен</Label>
                  </div>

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
                      data-testid="button-submit-edit"
                    >
                      {updateMutation.isPending ? "Сохранение..." : "Сохранить"}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>

            {/* Delete Dialog */}
            <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Подтвердите удаление</DialogTitle>
                  <DialogDescription>
                    Вы уверены, что хотите удалить этого получателя? Это действие нельзя отменить.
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
                    onClick={() => selectedRecipientId && deleteMutation.mutate(selectedRecipientId)}
                    disabled={deleteMutation.isPending}
                    data-testid="button-confirm-delete"
                  >
                    {deleteMutation.isPending ? "Удаление..." : "Удалить"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </main>
    </div>
  );
}
