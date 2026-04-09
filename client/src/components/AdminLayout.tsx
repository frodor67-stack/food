import React, { useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { Link, useLocation } from "wouter";
import {
    ShoppingCart,
    Users,
    Building2,
    FileText,
    LogOut,
    Lock,
    LayoutDashboard
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/context/LanguageContext";
import { useToast } from "@/hooks/use-toast";

type AdminPermission = 'orders' | 'users' | 'organizations' | 'reports' | 'organizations_view' | 'organizations_manage' | 'locations_manage';

interface AdminLayoutProps {
    children: React.ReactNode;
    requiredPermission?: AdminPermission;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({ children, requiredPermission }) => {
    const { user, logout } = useAuth();
    const [location, setLocation] = useLocation();
    const { t } = useLanguage();
    const { toast } = useToast();

    // Redirect if not logged in or not admin/supplier
    if (!user || (user.role !== 'admin' && user.role !== 'supplier' && user.role !== 'superadmin')) {
        return <div className="p-8 text-center text-red-600">Доступ запрещен. Требуются права администратора или поставщика.</div>;
    }

    // Get permissions
    // For admins: use adminPermissions
    // IF adminPermissions is empty/undefined AND role is admin, it usually means FULL access in legacy,
    // BUT we are moving to secure mode. 
    // To support "Dashboard" visibility:
    // - Superadmin: All access
    // - Admin with empty permissions: Full access (legacy) OR No access (secure)?
    //   Current backend logic: empty permissions = no sensitive access.
    //   Let's assume IF adminPermissions is defined, we follow it.
    const permissions = React.useMemo(() => {
        if (user.role === 'superadmin') return ['orders', 'users', 'organizations', 'reports', 'delete_users', 'dashboard', 'organizations_view', 'organizations_manage', 'locations_manage']; // Superadmin has everything
        if (user.role === 'supplier') return ['reports'];
        if (user.role === 'accountant') return ['reports']; // Simple accountant role

        // For standard admin
        return user.adminPermissions || [];
    }, [user]);

    const menuItems = [
        {
            id: 'dashboard',
            label: 'Главная',
            icon: LayoutDashboard,
            href: '/',
            // Dashboard is visible if you are superadmin OR if you have NO granular restrictions (legacy full admin)
            // OR if we explicitly decide to show it. 
            // Strategy: Hide dashboard for restricted admins to prevent confusion, unless they explicitly have it (not yet implemented in DB)
            // For now: visible if permissions array is empty (legacy full admin) OR if user is superadmin
            // Actually, better UX: Only show if user has access to at least something. 
            // Let's make it always visible in menu, but we redirect away if needed? 
            // User requested: "make main page the first available one".
            // So we will hide it from menu if it's not the first available or if it's useless.
            // Let's hide 'Dashboard' for restricted admins.
            permission: 'dashboard' as any, // Virtual permission
            alwaysVisible: user.role === 'superadmin' || (!user.adminPermissions || user.adminPermissions.length === 0)
        },
        { id: 'orders', label: t('admin.orders'), icon: ShoppingCart, href: '/admin/orders', permission: 'orders' },
        { id: 'users', label: t('admin.users'), icon: Users, href: '/admin/users', permission: 'users' },
        {
            id: 'organizations',
            label: t('admin.organizations'),
            icon: Building2,
            href: '/admin/organizations',
            // Visible if has ANY of these permissions
            requiredPermissions: ['organizations', 'organizations_view', 'organizations_manage', 'locations_manage']
        },
        { id: 'reports', label: t('admin.reports'), icon: FileText, href: '/admin/reports', permission: 'reports' },
    ];

    // Filter menu items based on permissions
    const visibleMenuItems = menuItems.filter(item => {
        if (item.alwaysVisible) return true;

        // Specific check for 'dashboard' virtual permission logic if we wanted complex logic
        // But 'alwaysVisible' handles the Superadmin/LegacyAdmin case.

        if (item.requiredPermissions) {
            return item.requiredPermissions.some(p => permissions.includes(p));
        }

        return item.permission && permissions.includes(item.permission);
    });

    // SMART REDIRECT LOGIC
    useEffect(() => {
        // Only run on client and if strictly at root '/'
        if (location === '/') {
            // Check if Dashboard is actually allowed/visible
            const isDashboardVisible = visibleMenuItems.some(i => i.id === 'dashboard');

            if (!isDashboardVisible && visibleMenuItems.length > 0) {
                // If dashboard is hidden (e.g. restricted admin), go to first allowed page
                // e.g. /admin/orders
                const firstAllowed = visibleMenuItems[0];
                if (firstAllowed.href !== '/') {
                    setLocation(firstAllowed.href);
                }
            }
        }
    }, [location, visibleMenuItems, setLocation]);


    // Check access to current page
    // If requiredPermission is set, check it.
    // Exception: Dashboard (/) doesn't have requiredPermission prop usually, but if we wanted to secure it...
    // The redirect logic above handles the UX.
    const hasAccess = !requiredPermission || permissions.includes(requiredPermission);

    if (!hasAccess) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
                <div className="bg-white p-8 rounded-lg shadow-md max-w-md w-full text-center space-y-4">
                    <div className="mx-auto w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                        <Lock className="w-6 h-6 text-red-600" />
                    </div>
                    <h1 className="text-xl font-bold text-gray-900">Доступ запрещен</h1>
                    <p className="text-gray-600">
                        У вас нет прав для просмотра этого раздела.
                    </p>

                    <div className="flex flex-col space-y-2">
                        {/* Button to go to first available page */}
                        {visibleMenuItems.length > 0 && (
                            <Link href={visibleMenuItems[0].href}>
                                <Button className="w-full" variant="outline">
                                    Перейти в {visibleMenuItems[0].label}
                                </Button>
                            </Link>
                        )}

                        {/* Logout Button - Requested by User */}
                        <Button onClick={logout} variant="destructive" className="w-full">
                            <LogOut className="w-4 h-4 mr-2" />
                            Выйти
                        </Button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row">
            {/* Sidebar - Desktop */}
            <div className="hidden md:flex md:w-64 bg-white border-r border-gray-200 flex-col sticky top-0 h-screen">
                <div className="p-4 lg:p-6">
                    <h1 className="text-base lg:text-lg font-semibold text-gray-900">{t('admin.management')}</h1>
                    <p className="text-xs text-gray-500 mt-1 truncate" title={user.fullName || user.username}>
                        {user.fullName || user.username}
                        <br />
                        <span className="text-xs text-gray-400 opacity-75">{user.role}</span>
                    </p>
                </div>

                <nav className="flex-1 px-3 lg:px-4 space-y-1 lg:space-y-2 overflow-y-auto">
                    {visibleMenuItems.map((item) => {
                        // Check if active based on path. 
                        const isActive = item.href === '/'
                            ? location === '/'
                            : location.startsWith(item.href);

                        const Icon = item.icon;

                        return (
                            <Link key={item.id} href={item.href}>
                                <div
                                    className={`flex items-center space-x-2 lg:space-x-3 px-2 lg:px-3 py-2 rounded-lg text-xs lg:text-sm font-medium transition-colors cursor-pointer ${isActive
                                        ? 'bg-red-600 text-white'
                                        : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                                        }`}
                                >
                                    <Icon className="w-4 h-4 lg:w-5 lg:h-5" />
                                    <span>{item.label}</span>
                                </div>
                            </Link>
                        );
                    })}
                </nav>

                <div className="p-4 border-t border-gray-200">
                    <Link href="/admin/change-password">
                        <Button variant="ghost" size="sm" className="w-full justify-start text-gray-600 mb-2">
                            <Lock className="w-4 h-4 mr-2" />
                            Пароль
                        </Button>
                    </Link>
                    <Button variant="ghost" size="sm" onClick={logout} className="w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-50">
                        <LogOut className="w-4 h-4 mr-2" />
                        {t('common.logout')}
                    </Button>
                </div>
            </div>

            {/* Mobile Navigation */}
            <div className="md:hidden bg-white border-b border-gray-200 sticky top-0 z-10">
                <div className="flex items-center justify-between p-4">
                    <h1 className="text-lg font-semibold text-gray-900">{t('admin.management')}</h1>
                    <Button variant="ghost" size="sm" onClick={logout} className="text-sm">
                        <LogOut className="w-4 h-4 mr-1" />
                        {t('common.logout')}
                    </Button>
                </div>
                <nav className="flex overflow-x-auto pb-2 px-4 space-x-2 scrollbar-hide">
                    {visibleMenuItems.map((item) => {
                        const isActive = item.href === '/'
                            ? location === '/'
                            : location.startsWith(item.href);
                        const Icon = item.icon;

                        return (
                            <Link key={item.id} href={item.href}>
                                <div
                                    className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${isActive
                                        ? 'bg-red-600 text-white'
                                        : 'text-gray-600 bg-gray-100'
                                        }`}
                                >
                                    <Icon className="w-4 h-4" />
                                    <span>{item.label}</span>
                                </div>
                            </Link>
                        );
                    })}
                </nav>
            </div>

            {/* Main Content */}
            <main className="flex-1 overflow-auto p-4 sm:p-6 lg:p-8">
                {children}
            </main>
        </div>
    );
};
