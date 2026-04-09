import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLanguage } from '@/context/LanguageContext';
import { AlertCircle, CheckCircle, Loader2, Server, Play, TestTube, LogOut, Users, Shield, Settings, Mail, FileText, RefreshCw, History } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { insertFtpSyncSettingsSchema, type InsertFtpSyncSettings } from "@shared/schema";
import { LoadingDialog } from "@/components/LoadingDialog";

const ftpSettingsSchema = insertFtpSyncSettingsSchema.extend({
  host: z.string().min(1, "Введите хост FTP сервера"),
  port: z.coerce.number().min(1).max(65535, "Порт должен быть от 1 до 65535"),
  path: z.string().min(1, "Введите путь к каталогу"),
  username: z.string().min(1, "Введите имя пользователя"),
  password: z.string().min(1, "Введите пароль"),
  cronSchedule: z.string().min(1, "Введите расписание cron"),
  notificationEmail: z.string().email("Неверный формат email").optional().or(z.literal("")),
});

type FtpSettingsFormData = z.infer<typeof ftpSettingsSchema>;

export default function SuperAdminFtpSync() {
  const { user, logout } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { t } = useLanguage();
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  useEffect(() => {
    if (!user || user.role !== "superadmin") {
      setLocation("/superadmin/login");
    }
  }, [user, setLocation]);

  if (!user || user.role !== "superadmin") {
    return null;
  }

  const handleLogout = () => {
    logout();
    setLocation("/superadmin/login");
  };

  const { data: settings, isLoading } = useQuery<any>({
    queryKey: ['/api/superadmin/ftp-settings'],
  });

  const form = useForm<FtpSettingsFormData>({
    resolver: zodResolver(ftpSettingsSchema),
    defaultValues: {
      host: "",
      port: 21,
      path: "/",
      username: "",
      password: "",
      cronSchedule: "0 2 * * *",
      notificationEmail: "",
      active: true,
    },
  });

  useEffect(() => {
    if (settings) {
      form.reset({
        host: settings.host || "",
        port: settings.port || 21,
        path: settings.path || "/",
        username: settings.username || "",
        password: settings.password || "",
        cronSchedule: settings.cronSchedule || "0 2 * * *",
        notificationEmail: settings.notificationEmail || "",
        active: settings.active ?? true,
      });
    }
  }, [settings, form]);

  const saveSettingsMutation = useMutation({
    mutationFn: async (data: FtpSettingsFormData) => {
      return apiRequest('/api/superadmin/ftp-settings', 'POST', data);
    },
    onSuccess: () => {
      toast({
        title: t('ftpSync.settingsSaved'),
        description: t('ftpSync.settingsSavedDesc'),
      });
      queryClient.invalidateQueries({ queryKey: ['/api/superadmin/ftp-settings'] });
      setTestResult(null);
    },
    onError: (error: any) => {
      toast({
        title: t('common.error'),
        description: error.message || t('ftpSync.settingsSaveError'),
        variant: "destructive",
      });
    },
  });

  const testConnectionMutation = useMutation({
    mutationFn: async () => {
      const values = form.getValues();
      return apiRequest('/api/superadmin/ftp-test', 'POST', {
        host: values.host,
        port: values.port,
        username: values.username,
        password: values.password,
        path: values.path,
      });
    },
    onSuccess: (data) => {
      setTestResult(data);
    },
    onError: (error: any) => {
      setTestResult({
        success: false,
        message: error.message || t('ftpSync.testConnectionError'),
      });
    },
  });

  const syncNowMutation = useMutation({
    mutationFn: async () => {
      return apiRequest('/api/superadmin/ftp-sync-now', 'POST');
    },
    onSuccess: (data) => {
      if (data.success) {
        toast({
          title: t('ftpSync.syncSuccess'),
          description: `${t('ftpSync.added')}: ${data.employeesAdded}, ${t('ftpSync.updated')}: ${data.employeesUpdated}`,
        });
      } else {
        toast({
          title: t('ftpSync.syncPartialSuccess'),
          description: `${t('ftpSync.added')}: ${data.employeesAdded}, ${t('ftpSync.updated')}: ${data.employeesUpdated}, ${t('ftpSync.errors')}: ${data.errors.length}`,
          variant: "destructive",
        });
      }
    },
    onError: (error: any) => {
      toast({
        title: t('common.error'),
        description: error.message || t('ftpSync.syncError'),
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: FtpSettingsFormData) => {
    saveSettingsMutation.mutate(data);
  };

  const handleTestConnection = () => {
    const errors = form.formState.errors;
    if (errors.host || errors.port || errors.username || errors.password || errors.path) {
      toast({
        title: t('common.error'),
        description: t('ftpSync.fillRequiredFields'),
        variant: "destructive",
      });
      return;
    }

    testConnectionMutation.mutate();
  };

  const handleSyncNow = () => {
    if (!settings) {
      toast({
        title: t('common.error'),
        description: t('ftpSync.saveSettingsFirst'),
        variant: "destructive",
      });
      return;
    }

    syncNowMutation.mutate();
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
      </div>
    );
  }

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
              className="w-full flex items-center gap-3 px-4 py-3 bg-purple-50 text-purple-700 rounded-lg font-medium transition-colors"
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
              <h1 className="text-2xl font-bold text-gray-900">{t('ftpSync.title')}</h1>
              <p className="text-sm text-gray-600 mt-1">{t('ftpSync.description')}</p>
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
          <div className="max-w-4xl mx-auto">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Server className="h-6 w-6" />
                  Настройки FTP
                </CardTitle>
                <CardDescription>
                  Конфигурация подключения и расписания синхронизации
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="host">{t('ftpSync.host')} *</Label>
                      <Input
                        id="host"
                        {...form.register("host")}
                        placeholder="ftp.example.com"
                        data-testid="input-ftp-host"
                      />
                      {form.formState.errors.host && (
                        <p className="text-sm text-red-600">{form.formState.errors.host.message}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="port">{t('ftpSync.port')} *</Label>
                      <Input
                        id="port"
                        type="number"
                        {...form.register("port")}
                        placeholder="21"
                        data-testid="input-ftp-port"
                      />
                      {form.formState.errors.port && (
                        <p className="text-sm text-red-600">{form.formState.errors.port.message}</p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="path">{t('ftpSync.path')} *</Label>
                    <Input
                      id="path"
                      {...form.register("path")}
                      placeholder="/employees"
                      data-testid="input-ftp-path"
                    />
                    {form.formState.errors.path && (
                      <p className="text-sm text-red-600">{form.formState.errors.path.message}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="username">{t('ftpSync.username')} *</Label>
                      <Input
                        id="username"
                        {...form.register("username")}
                        placeholder={t('ftpSync.username')}
                        data-testid="input-ftp-username"
                      />
                      {form.formState.errors.username && (
                        <p className="text-sm text-red-600">{form.formState.errors.username.message}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="password">{t('ftpSync.password')} *</Label>
                      <Input
                        id="password"
                        type="password"
                        {...form.register("password")}
                        placeholder={t('ftpSync.password')}
                        data-testid="input-ftp-password"
                      />
                      {form.formState.errors.password && (
                        <p className="text-sm text-red-600">{form.formState.errors.password.message}</p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="cronSchedule">{t('ftpSync.cronSchedule')} *</Label>
                    <Input
                      id="cronSchedule"
                      {...form.register("cronSchedule")}
                      placeholder="0 2 * * *"
                      data-testid="input-cron-schedule"
                    />
                    <p className="text-sm text-gray-500">
                      {t('ftpSync.cronHelp')}
                    </p>
                    {form.formState.errors.cronSchedule && (
                      <p className="text-sm text-red-600">{form.formState.errors.cronSchedule.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="notificationEmail">{t('ftpSync.notificationEmail')}</Label>
                    <Input
                      id="notificationEmail"
                      type="email"
                      {...form.register("notificationEmail")}
                      placeholder="admin@example.com"
                      data-testid="input-notification-email"
                    />
                    <p className="text-sm text-gray-500">
                      {t('ftpSync.emailHelp')}
                    </p>
                    {form.formState.errors.notificationEmail && (
                      <p className="text-sm text-red-600">{form.formState.errors.notificationEmail.message}</p>
                    )}
                  </div>

                  {testResult && (
                    <Alert variant={testResult.success ? "default" : "destructive"}>
                      {testResult.success ? (
                        <CheckCircle className="h-4 w-4" />
                      ) : (
                        <AlertCircle className="h-4 w-4" />
                      )}
                      <AlertDescription>
                        {testResult.message}
                      </AlertDescription>
                    </Alert>
                  )}

                  <div className="flex gap-3 pt-4">
                    <Button
                      type="submit"
                      disabled={saveSettingsMutation.isPending}
                      data-testid="button-save-settings"
                    >
                      {saveSettingsMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      {t('common.save')}
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleTestConnection}
                      disabled={testConnectionMutation.isPending}
                      data-testid="button-test-connection"
                    >
                      {testConnectionMutation.isPending ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <TestTube className="mr-2 h-4 w-4" />
                      )}
                      {t('ftpSync.testConnection')}
                    </Button>

                    <Button
                      type="button"
                      variant="secondary"
                      onClick={handleSyncNow}
                      disabled={syncNowMutation.isPending || !settings}
                      data-testid="button-sync-now"
                    >
                      {syncNowMutation.isPending ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <Play className="mr-2 h-4 w-4" />
                      )}
                      {t('ftpSync.syncNow')}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      <LoadingDialog
        open={testConnectionMutation.isPending}
        title={t('ftpSync.testingConnection')}
        description={t('ftpSync.testingConnectionDesc')}
      />

      <LoadingDialog
        open={syncNowMutation.isPending}
        title={t('ftpSync.syncInProgress')}
        description={t('ftpSync.syncInProgressDesc')}
      />
    </div>
  );
}
