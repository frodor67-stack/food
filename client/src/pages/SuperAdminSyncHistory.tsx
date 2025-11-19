import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { useLanguage } from '@/context/LanguageContext';
import { History, Loader2, CheckCircle, XCircle, AlertCircle, ChevronLeft, ChevronRight, LogOut, Users, Shield, Settings, Mail, FileText, RefreshCw } from "lucide-react";
import { format } from "date-fns";
import { ru, enUS, tr } from "date-fns/locale";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const getDateLocale = (lang: string) => {
  switch (lang) {
    case 'ru': return ru;
    case 'tr': return tr;
    default: return enUS;
  }
};

const statusConfig = {
  success: {
    color: "bg-green-100 text-green-800",
    icon: CheckCircle,
    label: "Успешно",
  },
  partial: {
    color: "bg-yellow-100 text-yellow-800",
    icon: AlertCircle,
    label: "Частично",
  },
  error: {
    color: "bg-red-100 text-red-800",
    icon: XCircle,
    label: "Ошибка",
  },
};

export default function SuperAdminSyncHistory() {
  const { user, logout } = useAuth();
  const [, setLocation] = useLocation();
  const { t, language } = useLanguage();
  const [page, setPage] = useState(0);
  const [selectedLog, setSelectedLog] = useState<any | null>(null);
  const limit = 25;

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

  const { data, isLoading } = useQuery({
    queryKey: [`/api/superadmin/sync-logs?limit=${limit}&offset=${page * limit}`],
  });

  const logs = data?.logs || [];
  const total = data?.total || 0;
  const totalPages = Math.ceil(total / limit);

  const handleViewDetails = (log: any) => {
    setSelectedLog(log);
  };

  if (isLoading && !data) {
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
              className="w-full flex items-center gap-3 px-4 py-3 bg-purple-50 text-purple-700 rounded-lg font-medium transition-colors"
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
              <h1 className="text-2xl font-bold text-gray-900">{t('ftpSync.syncHistory')}</h1>
              <p className="text-sm text-gray-600 mt-1">{t('ftpSync.syncHistoryDesc')}</p>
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
              <CardTitle className="flex items-center gap-2">
                <History className="h-6 w-6" />
                История синхронизаций
              </CardTitle>
              <CardDescription>
                Детальный просмотр всех автоматических и ручных синхронизаций
              </CardDescription>
            </CardHeader>
            <CardContent>
          {logs.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              {t('ftpSync.noSyncHistory')}
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('ftpSync.date')}</TableHead>
                    <TableHead>{t('ftpSync.status')}</TableHead>
                    <TableHead>{t('ftpSync.triggeredBy')}</TableHead>
                    <TableHead className="text-right">{t('ftpSync.added')}</TableHead>
                    <TableHead className="text-right">{t('ftpSync.updated')}</TableHead>
                    <TableHead className="text-right">{t('ftpSync.orgsCreated')}</TableHead>
                    <TableHead className="text-right">{t('ftpSync.errors')}</TableHead>
                    <TableHead>{t('common.actions')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((log: any) => {
                    const status = statusConfig[log.status as keyof typeof statusConfig] || statusConfig.error;
                    const StatusIcon = status.icon;
                    const duration = log.completedAt
                      ? Math.round(
                          (new Date(log.completedAt).getTime() - new Date(log.startedAt).getTime()) / 1000
                        )
                      : null;

                    return (
                      <TableRow key={log.id}>
                        <TableCell>
                          <div>
                            <div className="font-medium">
                              {format(new Date(log.startedAt), 'PPP', { locale: getDateLocale(language) })}
                            </div>
                            <div className="text-sm text-gray-500">
                              {format(new Date(log.startedAt), 'HH:mm:ss')}
                              {duration !== null && ` (${duration}s)`}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge className={status.color}>
                            <StatusIcon className="h-3 w-3 mr-1" />
                            {status.label}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {log.triggeredBy === 'manual' ? t('ftpSync.manual') : t('ftpSync.scheduled')}
                        </TableCell>
                        <TableCell className="text-right font-medium text-green-600">
                          {log.employeesAdded}
                        </TableCell>
                        <TableCell className="text-right font-medium text-blue-600">
                          {log.employeesUpdated}
                        </TableCell>
                        <TableCell className="text-right font-medium text-purple-600">
                          {log.organizationsCreated}
                        </TableCell>
                        <TableCell className="text-right">
                          {log.errors && Array.isArray(log.errors) ? (
                            <span className="font-medium text-red-600">{log.errors.length}</span>
                          ) : (
                            <span className="text-gray-400">0</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {log.errors && Array.isArray(log.errors) && log.errors.length > 0 && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleViewDetails(log)}
                              data-testid={`button-view-details-${log.id}`}
                            >
                              {t('common.details')}
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>

              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-4">
                  <div className="text-sm text-gray-500">
                    {t('common.page')} {page + 1} {t('common.of')} {totalPages}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage(p => Math.max(0, p - 1))}
                      disabled={page === 0}
                      data-testid="button-prev-page"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      {t('common.previous')}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                      disabled={page >= totalPages - 1}
                      data-testid="button-next-page"
                    >
                      {t('common.next')}
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!selectedLog} onOpenChange={() => setSelectedLog(null)}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t('ftpSync.errorDetails')}</DialogTitle>
            <DialogDescription>
              {selectedLog && format(new Date(selectedLog.startedAt), 'PPP HH:mm:ss', { locale: getDateLocale(language) })}
            </DialogDescription>
          </DialogHeader>
          {selectedLog && selectedLog.errors && (
            <div className="space-y-3">
              {selectedLog.errors.map((error: any, index: number) => (
                <div key={index} className="border border-red-200 rounded-lg p-4 bg-red-50">
                  <div className="font-semibold text-red-800 mb-2">
                    {t('common.error')} {index + 1}
                  </div>
                  <div className="text-sm text-red-700 mb-1">
                    <strong>{t('common.message')}:</strong> {error.message}
                  </div>
                  {error.details && (
                    <div className="text-sm text-red-600">
                      <strong>{t('common.details')}:</strong>{' '}
                      <pre className="mt-1 bg-red-100 p-2 rounded text-xs overflow-x-auto">
                        {typeof error.details === 'string' ? error.details : JSON.stringify(error.details, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
        </div>
      </main>
    </div>
  );
}
