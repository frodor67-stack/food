import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { LanguageProvider } from "@/context/LanguageContext";
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { SystemSettings } from "@shared/schema";

import { Screen } from "@/pages/Screen";
import MaintenancePage from "@/pages/MaintenancePage";
import { EmployeeLogin } from "@/pages/EmployeeLogin";
import { AdminLogin } from "@/pages/AdminLogin";
import { Dashboard } from "@/pages/Dashboard";
import { CreateOrder } from "@/pages/CreateOrder";
import { MyOrders } from "@/pages/MyOrders";
import { PickupOrder } from "@/pages/PickupOrder";
import { UserProfile } from "@/pages/UserProfile";
import { AdminOrders } from "@/pages/AdminOrders";
import { AdminDashboard } from "@/pages/AdminDashboard";
import { AdminUsers } from "@/pages/AdminUsers";
import { AdminOrganizations } from "@/pages/AdminOrganizations";
import { AdminReports } from "@/pages/AdminReports";
import { AdminChangePassword } from "@/pages/AdminChangePassword";
import { AccountantReports } from "@/pages/AccountantReports";
import { InitDatabase } from "@/pages/InitDatabase";
import OperatorLogin from "@/pages/OperatorLogin";
import OperatorOrders from "@/pages/OperatorOrders";
import OperatorIssue from "@/pages/OperatorIssue";
import OperatorProfile from "@/pages/OperatorProfile";
import OperatorReportsPage from "@/pages/OperatorReportsPage";
import { SuperAdminLogin } from "@/pages/SuperAdminLogin";
import SuperAdminUsers from "@/pages/SuperAdminUsers";
import SuperAdminSmtp from "@/pages/SuperAdminSmtp";
import SuperAdminEmailRecipients from "@/pages/SuperAdminEmailRecipients";
import SuperAdminAuditLogs from "@/pages/SuperAdminAuditLogs";
import SuperAdminFtpSync from "@/pages/SuperAdminFtpSync";
import SuperAdminSyncHistory from "@/pages/SuperAdminSyncHistory";
import SuperAdminGeneralSettings from "@/pages/SuperAdminGeneralSettings";

function AppContent() {
  const { isAuthenticated, user } = useAuth();
  const [location, setLocation] = useLocation();

  const { data: settings } = useQuery<SystemSettings>({
    queryKey: ['/api/system-settings'],
    queryFn: async () => {
      const resp = await fetch('/api/system-settings');
      if (!resp.ok) throw new Error('Failed to fetch settings');
      return resp.json();
    }
  });

  // Перенаправление после входа
  useEffect(() => {
    if (isAuthenticated && user) {
      const loginPaths = ['/employee/login', '/admin/login', '/operator/login', '/superadmin/login', '/accountant/login', '/'];
      if (loginPaths.includes(location)) {
        if (user.role === 'superadmin') {
          setLocation('/superadmin/users');
        } else if (user.role === 'admin') {
          // Redirect to root, AdminLayout will handle smart redirect based on permissions
          setLocation('/');
        } else if (user.role === 'supplier') {
          setLocation('/supplier/reports');
        } else if (user.role === 'accountant') {
          setLocation('/accountant/reports');
        } else if (user.role === 'operator') {
          setLocation('/operator/orders');
        } else {
          setLocation('/create-order');
        }
      }
    }
  }, [isAuthenticated, user, location, setLocation]);

  // Проверка режима техработ для обычных пользователей
  useEffect(() => {
    if (settings?.maintenanceMode && user?.role === 'user' && location !== '/maintenance') {
      setLocation('/maintenance');
    }
  }, [settings, user, location, setLocation]);

  return (
    <Switch>
      {/* Public routes */}
      <Route path="/init-db" component={InitDatabase} />
      <Route path="/employee/login" component={EmployeeLogin} />
      <Route path="/admin/login" component={AdminLogin} />
      <Route path="/accountant/login" component={AdminLogin} />
      <Route path="/operator/login" component={OperatorLogin} />
      <Route path="/superadmin/login" component={SuperAdminLogin} />
      <Route path="/maintenance" component={MaintenancePage} />

      {!isAuthenticated ? (
        <Route component={Screen} />
      ) : user?.role === 'superadmin' ? (
        <>
          <Route path="/" component={SuperAdminUsers} />
          <Route path="/superadmin/users" component={SuperAdminUsers} />
          <Route path="/superadmin/smtp" component={SuperAdminSmtp} />
          <Route path="/superadmin/settings" component={SuperAdminGeneralSettings} />
          <Route path="/superadmin/email-recipients" component={SuperAdminEmailRecipients} />
          <Route path="/superadmin/audit-logs" component={SuperAdminAuditLogs} />
          <Route path="/superadmin/ftp-sync" component={SuperAdminFtpSync} />
          <Route path="/superadmin/sync-history" component={SuperAdminSyncHistory} />
        </>
      ) : user?.role === 'admin' ? (
        <>
          <Route path="/" component={AdminDashboard} />
          <Route path="/admin/orders" component={AdminOrders} />
          <Route path="/admin/users" component={AdminUsers} />
          <Route path="/admin/organizations" component={AdminOrganizations} />
          <Route path="/admin/reports" component={AdminReports} />
          <Route path="/admin/change-password" component={AdminChangePassword} />
        </>
      ) : user?.role === 'supplier' ? (
        <>
          <Route path="/" component={AdminReports} />
          <Route path="/supplier/reports" component={AdminReports} />
        </>
      ) : user?.role === 'accountant' ? (
        <>
          <Route path="/" component={AccountantReports} />
          <Route path="/accountant/reports" component={AccountantReports} />
        </>
      ) : user?.role === 'operator' ? (
        <>
          <Route path="/" component={OperatorOrders} />
          <Route path="/operator/orders" component={OperatorOrders} />
          <Route path="/operator/issue" component={OperatorIssue} />
          <Route path="/operator/reports" component={OperatorReportsPage} />
          <Route path="/operator/profile" component={OperatorProfile} />
        </>
      ) : (
        <>
          <Route path="/" component={CreateOrder} />
          <Route path="/create-order" component={CreateOrder} />
          <Route path="/my-orders" component={MyOrders} />
          <Route path="/pickup" component={PickupOrder} />
          <Route path="/user/profile" component={UserProfile} />
          <Route path="/dashboard" component={Dashboard} />
        </>
      )}
      {/* Fallback to 404 */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <AuthProvider>
          <TooltipProvider>
            <Toaster />
            <AppContent />
          </TooltipProvider>
        </AuthProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
}

export default App;
