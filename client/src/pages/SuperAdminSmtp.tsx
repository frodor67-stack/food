import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { LogOut, Save, Mail, TestTube, Users, Shield, FileText, Settings, RefreshCw, History } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLanguage } from '@/context/LanguageContext';
import { Link } from "wouter";

const smtpFormSchema = z.object({
  host: z.string().min(1, "Введите SMTP сервер"),
  port: z.coerce.number().min(1).max(65535, "Порт должен быть от 1 до 65535"),
  secure: z.boolean(),
  username: z.string().min(1, "Введите имя пользователя"),
  password: z.string().min(1, "Введите пароль"),
  fromEmail: z.string().email("Введите корректный email"),
  fromName: z.string().min(1, "Введите имя отправителя"),
  active: z.boolean(),
});

type SmtpFormData = z.infer<typeof smtpFormSchema>;

export default function SuperAdminSmtp() {
  const { user, logout } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { t } = useLanguage();
  const [testEmail, setTestEmail] = useState("");
  const [isTesting, setIsTesting] = useState(false);

  useEffect(() => {
    if (!user || user.role !== "superadmin") {
      setLocation("/superadmin/login");
    }
  }, [user, setLocation]);

  if (!user || user.role !== "superadmin") {
    return null;
  }

  const { data: smtpSettings, isLoading } = useQuery<any>({
    queryKey: ["/api/superadmin/smtp-settings"],
  });

  const form = useForm<SmtpFormData>({
    resolver: zodResolver(smtpFormSchema),
    defaultValues: {
      host: "",
      port: 587,
      secure: true,
      username: "",
      password: "",
      fromEmail: "",
      fromName: "",
      active: true,
    },
  });

  useEffect(() => {
    if (smtpSettings) {
      form.reset({
        host: smtpSettings.host || "",
        port: smtpSettings.port || 587,
        secure: smtpSettings.secure ?? true,
        username: smtpSettings.username || "",
        password: smtpSettings.password || "",
        fromEmail: smtpSettings.fromEmail || "",
        fromName: smtpSettings.fromName || "",
        active: smtpSettings.active ?? true,
      });
    }
  }, [smtpSettings, form]);

  const saveMutation = useMutation({
    mutationFn: async (data: SmtpFormData) => {
      return await apiRequest("/api/superadmin/smtp-settings", "POST", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/superadmin/smtp-settings"] });
      toast({
        title: t('success'),
        description: "Настройки SMTP сохранены успешно",
      });
    },
    onError: (error: any) => {
      toast({
        title: t('error'),
        description: error.message || "Ошибка сохранения настроек SMTP",
        variant: "destructive",
      });
    },
  });

  const handleTest = async () => {
    if (!testEmail) {
      toast({
        title: t('error'),
        description: "Введите email для тестирования",
        variant: "destructive",
      });
      return;
    }

    setIsTesting(true);
    try {
      await apiRequest("/api/superadmin/test-smtp", "POST", { testEmail });
      toast({
        title: t('success'),
        description: `Тестовое письмо отправлено на ${testEmail}`,
      });
    } catch (error: any) {
      toast({
        title: t('error'),
        description: error.message || "Ошибка отправки тестового письма",
        variant: "destructive",
      });
    } finally {
      setIsTesting(false);
    }
  };

  const onSubmit = (data: SmtpFormData) => {
    saveMutation.mutate(data);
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
              className="w-full flex items-center gap-3 px-4 py-3 bg-purple-50 text-purple-700 rounded-lg font-medium transition-colors"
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
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1">
        {/* Top Bar */}
        <div className="bg-white border-b border-gray-200 px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{t('emailSettings')}</h1>
              <p className="text-sm text-gray-600 mt-1">Настройка SMTP сервера для отправки автоматических email отчетов</p>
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

            {isLoading ? (
              <Card>
                <CardHeader>
                  <Skeleton className="h-6 w-1/3" />
                </CardHeader>
                <CardContent className="space-y-4">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </CardContent>
              </Card>
            ) : (
              <form onSubmit={form.handleSubmit(onSubmit)}>
                <Card>
                  <CardHeader>
                    <CardTitle>SMTP Настройки</CardTitle>
                    <CardDescription>
                      Настройте SMTP сервер для отправки email отчетов
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="host">SMTP Сервер *</Label>
                        <Input
                          id="host"
                          data-testid="input-smtp-host"
                          {...form.register("host")}
                          placeholder="smtp.gmail.com"
                        />
                        {form.formState.errors.host && (
                          <p className="text-sm text-red-500">{form.formState.errors.host.message}</p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="port">Порт *</Label>
                        <Input
                          id="port"
                          type="number"
                          data-testid="input-smtp-port"
                          {...form.register("port")}
                          placeholder="587"
                        />
                        {form.formState.errors.port && (
                          <p className="text-sm text-red-500">{form.formState.errors.port.message}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Switch
                        id="secure"
                        data-testid="switch-smtp-secure"
                        checked={form.watch("secure")}
                        onCheckedChange={(checked) => form.setValue("secure", checked)}
                      />
                      <Label htmlFor="secure">Использовать SSL/TLS</Label>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="username">Имя пользователя *</Label>
                        <Input
                          id="username"
                          data-testid="input-smtp-username"
                          {...form.register("username")}
                          placeholder="user@example.com"
                        />
                        {form.formState.errors.username && (
                          <p className="text-sm text-red-500">{form.formState.errors.username.message}</p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="password">Пароль *</Label>
                        <Input
                          id="password"
                          type="password"
                          data-testid="input-smtp-password"
                          {...form.register("password")}
                          placeholder="••••••••"
                        />
                        {form.formState.errors.password && (
                          <p className="text-sm text-red-500">{form.formState.errors.password.message}</p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="fromEmail">Email отправителя *</Label>
                        <Input
                          id="fromEmail"
                          type="email"
                          data-testid="input-smtp-from-email"
                          {...form.register("fromEmail")}
                          placeholder="noreply@example.com"
                        />
                        {form.formState.errors.fromEmail && (
                          <p className="text-sm text-red-500">{form.formState.errors.fromEmail.message}</p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="fromName">Имя отправителя *</Label>
                        <Input
                          id="fromName"
                          data-testid="input-smtp-from-name"
                          {...form.register("fromName")}
                          placeholder="FoodOrder System"
                        />
                        {form.formState.errors.fromName && (
                          <p className="text-sm text-red-500">{form.formState.errors.fromName.message}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Switch
                        id="active"
                        data-testid="switch-smtp-active"
                        checked={form.watch("active")}
                        onCheckedChange={(checked) => form.setValue("active", checked)}
                      />
                      <Label htmlFor="active">Активировать SMTP</Label>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        type="submit"
                        disabled={saveMutation.isPending}
                        data-testid="button-save-smtp"
                      >
                        <Save className="h-4 w-4 mr-2" />
                        {saveMutation.isPending ? "Сохранение..." : "Сохранить"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                <Card className="mt-4">
                  <CardHeader>
                    <CardTitle>Тестирование SMTP</CardTitle>
                    <CardDescription>
                      Отправьте тестовое письмо для проверки настроек
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex gap-2">
                      <Input
                        type="email"
                        placeholder="test@example.com"
                        value={testEmail}
                        onChange={(e) => setTestEmail(e.target.value)}
                        data-testid="input-test-email"
                      />
                      <Button
                        type="button"
                        onClick={handleTest}
                        disabled={isTesting || !testEmail}
                        data-testid="button-test-smtp"
                      >
                        <TestTube className="h-4 w-4 mr-2" />
                        {isTesting ? "Отправка..." : "Тест"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
