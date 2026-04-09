import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { useLocation } from "wouter";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { SystemSettings } from "@shared/schema";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import {
    Loader2,
    Save,
    Settings2,
    ShieldAlert,
    LogOut,
    Shield,
    Users,
    Settings,
    Mail,
    FileText,
    RefreshCw,
    History,
    Download,
    Upload
} from "lucide-react";
import { useLanguage } from '@/context/LanguageContext';

export default function SuperAdminGeneralSettings() {
    const { user, logout } = useAuth();
    const [, setLocation] = useLocation();
    const { toast } = useToast();
    const { t } = useLanguage();
    const [message, setMessage] = useState("");
    const [isExporting, setIsExporting] = useState(false);
    const [isImporting, setIsImporting] = useState(false);

    // Role check
    useEffect(() => {
        if (!user || user.role !== "superadmin") {
            setLocation("/superadmin/login");
        }
    }, [user, setLocation]);

    const { data: settings, isLoading } = useQuery<SystemSettings>({
        queryKey: ["/api/superadmin/system-settings"],
    });

    useEffect(() => {
        if (settings && !message) {
            setMessage(settings.maintenanceMessage);
        }
    }, [settings, message]);

    const mutation = useMutation({
        mutationFn: async (updatedSettings: Partial<SystemSettings>) => {
            return await apiRequest("/api/superadmin/system-settings", "PATCH", updatedSettings);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["/api/superadmin/system-settings"] });
            queryClient.invalidateQueries({ queryKey: ["/api/system-settings"] });
            toast({
                title: "Настройки обновлены",
                description: "Изменения успешно сохранены",
            });
        },
        onError: (error: any) => {
            toast({
                title: "Ошибка",
                description: error.message,
                variant: "destructive",
            });
        },
    });

    const handleLogout = () => {
        logout();
        setLocation("/superadmin/login");
    };

    const handleExportDatabase = async () => {
        if (!user) return;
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

                queryClient.invalidateQueries({ queryKey: ["/api/superadmin/system-settings"] });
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

    if (!user || user.role !== "superadmin") {
        return null;
    }

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    const handleToggleMaintenance = (checked: boolean) => {
        mutation.mutate({ maintenanceMode: checked });
    };

    const handleSaveMessage = () => {
        mutation.mutate({ maintenanceMessage: message });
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
                            className="w-full flex items-center gap-3 px-4 py-3 bg-purple-50 text-purple-700 rounded-lg font-medium transition-colors"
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
                                disabled={isExporting}
                                className="w-full flex items-center gap-3 px-4 py-3 text-green-700 hover:bg-green-50 rounded-lg transition-colors font-medium disabled:opacity-50"
                                data-testid="button-export-db"
                            >
                                <Download className="h-5 w-5" />
                                <span>{isExporting ? "Экспорт..." : "Экспорт БД"}</span>
                            </button>

                            <button
                                onClick={handleImportDatabase}
                                disabled={isImporting}
                                className="w-full flex items-center gap-3 px-4 py-3 text-blue-700 hover:bg-blue-50 rounded-lg transition-colors font-medium disabled:opacity-50"
                                data-testid="button-import-db"
                            >
                                <Upload className="h-5 w-5" />
                                <span>{isImporting ? "Импорт..." : "Импорт БД"}</span>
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
                            <h1 className="text-2xl font-bold text-gray-900">Общие настройки</h1>
                            <p className="text-sm text-gray-600 mt-1">Управление глобальными параметрами и режимом обслуживания системы</p>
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
                    <div className="grid gap-6 md:grid-cols-2">
                        <Card>
                            <CardHeader>
                                <div className="flex items-center gap-2">
                                    <Settings2 className="h-5 w-5 text-purple-600" />
                                    <CardTitle>Режим обслуживания</CardTitle>
                                </div>
                                <CardDescription>
                                    Ограничивает доступ к системе для всех пользователей, кроме администраторов.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                <div className="flex items-center justify-between space-x-2">
                                    <Label htmlFor="maintenance-mode" className="flex flex-col space-y-1">
                                        <span>Включить режим техработ</span>
                                        <span className="font-normal text-xs text-muted-foreground">
                                            Сотрудники будут перенаправлены на сервисную страницу.
                                        </span>
                                    </Label>
                                    <Switch
                                        id="maintenance-mode"
                                        checked={settings?.maintenanceMode || false}
                                        onCheckedChange={handleToggleMaintenance}
                                        disabled={mutation.isPending}
                                    />
                                </div>

                                {settings?.maintenanceMode && (
                                    <div className="bg-amber-50 border border-amber-200 rounded-md p-4 flex gap-3 text-amber-800">
                                        <ShieldAlert className="h-5 w-5 shrink-0" />
                                        <div className="text-sm">
                                            <strong>Внимание:</strong> Режим техработ активен. Обычные пользователи не могут войти в систему. Фоновые задачи (FTP, Email) приостановлены.
                                        </div>
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle>Сообщение для пользователей</CardTitle>
                                <CardDescription>
                                    Это сообщение увидят пользователи на странице техработ.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="maintenance-message">Текст сообщения</Label>
                                    <Input
                                        id="maintenance-message"
                                        value={message}
                                        onChange={(e) => setMessage(e.target.value)}
                                        placeholder="Извините, мы скоро вернемся..."
                                    />
                                </div>
                                <Button
                                    onClick={handleSaveMessage}
                                    disabled={mutation.isPending || message === settings?.maintenanceMessage}
                                    className="w-full bg-purple-600 hover:bg-purple-700"
                                >
                                    {mutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                                    Сохранить сообщение
                                </Button>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </main>
        </div>
    );
}
