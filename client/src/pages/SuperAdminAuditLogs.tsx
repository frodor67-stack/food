import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { LogOut, FileText, Filter, X, Users, Shield, Mail, Settings } from "lucide-react";
import { format } from "date-fns";
import { ru, enUS, tr } from 'date-fns/locale';
import { useLanguage } from '@/context/LanguageContext';

const statusColors: Record<string, string> = {
  success: "bg-green-100 text-green-800",
  error: "bg-red-100 text-red-800",
};

const actionTranslations: Record<string, Record<string, string>> = {
  ru: {
    login: "Вход",
    login_failed: "Ошибка входа",
    create_order: "Создание заказа",
    issue_order: "Выдача заказа",
    create_user: "Создание пользователя",
    update_user: "Обновление пользователя",
    delete_user: "Удаление пользователя",
    test_smtp: "Тест SMTP",
  },
  en: {
    login: "Login",
    login_failed: "Login Failed",
    create_order: "Create Order",
    issue_order: "Issue Order",
    create_user: "Create User",
    update_user: "Update User",
    delete_user: "Delete User",
    test_smtp: "Test SMTP",
  },
  tr: {
    login: "Giriş",
    login_failed: "Giriş Hatası",
    create_order: "Sipariş Oluştur",
    issue_order: "Sipariş Ver",
    create_user: "Kullanıcı Oluştur",
    update_user: "Kullanıcıyı Güncelle",
    delete_user: "Kullanıcıyı Sil",
    test_smtp: "SMTP Testi",
  }
};

export default function SuperAdminAuditLogs() {
  const { user, logout } = useAuth();
  const [, setLocation] = useLocation();
  const { t, language } = useLanguage();
  
  const [filters, setFilters] = useState({
    action: "",
    entityType: "",
    status: "",
    startDate: "",
    endDate: "",
    userId: "",
  });
  
  const [page, setPage] = useState(1);
  const limit = 50;

  useEffect(() => {
    if (!user || user.role !== "superadmin") {
      setLocation("/superadmin/login");
    }
  }, [user, setLocation]);

  if (!user || user.role !== "superadmin") {
    return null;
  }

  const { data: logsData, isLoading } = useQuery({
    queryKey: ["/api/superadmin/audit-logs", filters, page],
    queryFn: async () => {
      const params = new URLSearchParams({
        limit: limit.toString(),
        offset: ((page - 1) * limit).toString(),
      });
      
      if (filters.action) params.append("action", filters.action);
      if (filters.entityType) params.append("entityType", filters.entityType);
      if (filters.status) params.append("status", filters.status);
      if (filters.startDate) params.append("startDate", filters.startDate);
      if (filters.endDate) params.append("endDate", filters.endDate);
      if (filters.userId) params.append("userId", filters.userId);
      
      const response = await fetch(`/api/superadmin/audit-logs?${params}`, {
        headers: {
          'X-User-Id': user.id.toString(),
          'X-User-Role': user.role,
        },
      });
      
      if (!response.ok) throw new Error("Failed to fetch logs");
      return response.json();
    },
  });

  const handleLogout = () => {
    logout();
    setLocation("/superadmin/login");
  };

  const clearFilters = () => {
    setFilters({
      action: "",
      entityType: "",
      status: "",
      startDate: "",
      endDate: "",
      userId: "",
    });
    setPage(1);
  };

  const totalPages = logsData ? Math.ceil(logsData.total / limit) : 0;

  const getDateLocale = () => {
    switch (language) {
      case 'ru': return ru;
      case 'en': return enUS;
      case 'tr': return tr;
      default: return enUS;
    }
  };

  const getActionTranslation = (action: string) => {
    return actionTranslations[language]?.[action] || action;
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
              className="w-full flex items-center gap-3 px-4 py-3 bg-purple-50 text-purple-700 rounded-lg font-medium transition-colors"
              data-testid="link-audit-logs"
            >
              <FileText className="h-5 w-5" />
              <span>{t('auditLogs')}</span>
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
              <h1 className="text-2xl font-bold text-gray-900">{t('auditLogs')}</h1>
              <p className="text-sm text-gray-600 mt-1">{t('auditLogsDescription')}</p>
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
          <div className="max-w-7xl mx-auto">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Filter className="h-5 w-5" />
                    {t('filters')}
                  </span>
                  {(filters.action || filters.entityType || filters.status || filters.startDate || filters.endDate || filters.userId) && (
                    <Button
                      onClick={clearFilters}
                      variant="ghost"
                      size="sm"
                      data-testid="button-clear-filters"
                    >
                      <X className="mr-2 h-4 w-4" />
                      {t('clearFilters')}
                    </Button>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="action">{t('action')}</Label>
                    <Select
                      value={filters.action}
                      onValueChange={(value) => {
                        setFilters({ ...filters, action: value });
                        setPage(1);
                      }}
                    >
                      <SelectTrigger id="action" data-testid="select-action">
                        <SelectValue placeholder={t('allActions')} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value=" ">{t('allActions')}</SelectItem>
                        <SelectItem value="login">{getActionTranslation('login')}</SelectItem>
                        <SelectItem value="login_failed">{getActionTranslation('login_failed')}</SelectItem>
                        <SelectItem value="create_order">{getActionTranslation('create_order')}</SelectItem>
                        <SelectItem value="issue_order">{getActionTranslation('issue_order')}</SelectItem>
                        <SelectItem value="create_user">{getActionTranslation('create_user')}</SelectItem>
                        <SelectItem value="update_user">{getActionTranslation('update_user')}</SelectItem>
                        <SelectItem value="delete_user">{getActionTranslation('delete_user')}</SelectItem>
                        <SelectItem value="test_smtp">{getActionTranslation('test_smtp')}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="entityType">{t('entityType')}</Label>
                    <Select
                      value={filters.entityType}
                      onValueChange={(value) => {
                        setFilters({ ...filters, entityType: value });
                        setPage(1);
                      }}
                    >
                      <SelectTrigger id="entityType" data-testid="select-entity-type">
                        <SelectValue placeholder={t('allTypes')} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value=" ">{t('allTypes')}</SelectItem>
                        <SelectItem value="user">{t('user')}</SelectItem>
                        <SelectItem value="order">{t('order')}</SelectItem>
                        <SelectItem value="organization">{t('organization')}</SelectItem>
                        <SelectItem value="smtp_settings">SMTP Settings</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="status">{t('status')}</Label>
                    <Select
                      value={filters.status}
                      onValueChange={(value) => {
                        setFilters({ ...filters, status: value });
                        setPage(1);
                      }}
                    >
                      <SelectTrigger id="status" data-testid="select-status">
                        <SelectValue placeholder={t('allStatuses')} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value=" ">{t('allStatuses')}</SelectItem>
                        <SelectItem value="success">{t('success')}</SelectItem>
                        <SelectItem value="error">{t('error')}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="startDate">{t('startDate')}</Label>
                    <Input
                      id="startDate"
                      type="date"
                      value={filters.startDate}
                      onChange={(e) => {
                        setFilters({ ...filters, startDate: e.target.value });
                        setPage(1);
                      }}
                      data-testid="input-start-date"
                    />
                  </div>

                  <div>
                    <Label htmlFor="endDate">{t('endDate')}</Label>
                    <Input
                      id="endDate"
                      type="date"
                      value={filters.endDate}
                      onChange={(e) => {
                        setFilters({ ...filters, endDate: e.target.value });
                        setPage(1);
                      }}
                      data-testid="input-end-date"
                    />
                  </div>

                  <div>
                    <Label htmlFor="userId">{t('userId')}</Label>
                    <Input
                      id="userId"
                      type="number"
                      placeholder={t('enterUserId')}
                      value={filters.userId}
                      onChange={(e) => {
                        setFilters({ ...filters, userId: e.target.value });
                        setPage(1);
                      }}
                      data-testid="input-user-id"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="mt-6">
              <CardHeader>
                <CardTitle>{t('logEntries')}</CardTitle>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="space-y-2">
                    {[...Array(10)].map((_, i) => (
                      <Skeleton key={i} className="h-12 w-full" />
                    ))}
                  </div>
                ) : logsData && logsData.logs.length > 0 ? (
                  <>
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>{t('timestamp')}</TableHead>
                            <TableHead>{t('user')}</TableHead>
                            <TableHead>{t('action')}</TableHead>
                            <TableHead>{t('entityType')}</TableHead>
                            <TableHead>{t('status')}</TableHead>
                            <TableHead>{t('details')}</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {logsData.logs.map((log: any) => (
                            <TableRow key={log.id} data-testid={`row-log-${log.id}`}>
                              <TableCell className="font-mono text-sm">
                                {format(new Date(log.createdAt), "dd.MM.yyyy HH:mm:ss", { locale: getDateLocale() })}
                              </TableCell>
                              <TableCell>
                                {log.userFullName || log.username || t('system')}
                              </TableCell>
                              <TableCell>
                                {getActionTranslation(log.action)}
                              </TableCell>
                              <TableCell>
                                {log.entityType || "-"}
                              </TableCell>
                              <TableCell>
                                <Badge className={statusColors[log.status] || "bg-gray-100 text-gray-800"}>
                                  {log.status === 'success' ? t('success') : t('error')}
                                </Badge>
                              </TableCell>
                              <TableCell className="max-w-md truncate">
                                {log.errorMessage ? (
                                  <span className="text-red-600">{log.errorMessage}</span>
                                ) : log.details ? (
                                  <span className="text-sm text-gray-600">
                                    {JSON.stringify(log.details)}
                                  </span>
                                ) : (
                                  "-"
                                )}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>

                    <div className="flex items-center justify-between mt-4">
                      <p className="text-sm text-gray-600">
                        {t('showing')} {((page - 1) * limit) + 1}-{Math.min(page * limit, logsData.total)} {t('of')} {logsData.total}
                      </p>
                      <div className="flex gap-2">
                        <Button
                          onClick={() => setPage(page - 1)}
                          disabled={page === 1}
                          variant="outline"
                          size="sm"
                          data-testid="button-prev-page"
                        >
                          {t('previous')}
                        </Button>
                        <span className="flex items-center px-4 text-sm">
                          {t('page')} {page} {t('of')} {totalPages}
                        </span>
                        <Button
                          onClick={() => setPage(page + 1)}
                          disabled={page >= totalPages}
                          variant="outline"
                          size="sm"
                          data-testid="button-next-page"
                        >
                          {t('next')}
                        </Button>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-12">
                    <FileText className="mx-auto h-12 w-12 text-gray-400" />
                    <p className="mt-4 text-gray-600">{t('noLogsFound')}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
