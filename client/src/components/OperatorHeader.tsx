import { useAuth } from "@/context/AuthContext";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { User, LogOut, Lock, ChevronDown } from "lucide-react";
import { useLanguage } from '@/context/LanguageContext';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';

interface OperatorHeaderProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

export function OperatorHeader({ title, subtitle, actions }: OperatorHeaderProps) {
  const { user, logout } = useAuth();
  const [location, setLocation] = useLocation();
  const { t } = useLanguage();

  const handleLogout = () => {
    logout();
    setLocation("/operator/login");
  };

  const navigateToProfile = () => {
    setLocation("/operator/profile");
  };

  const isOnProfilePage = location.includes("/operator/profile");

  return (
    <header className="bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex-1 min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 truncate">{title}</h1>
            {subtitle && (
              <p className="text-sm text-gray-600 mt-1 truncate">{subtitle}</p>
            )}
          </div>
          
          <div className="flex flex-wrap gap-2 items-center">
            {/* Additional action buttons */}
            {actions}
            
            <LanguageSwitcher />
            
            {/* User dropdown menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  className="text-gray-700 border-gray-300 min-w-0"
                  data-testid="button-user-menu"
                >
                  <User className="w-4 h-4 mr-2 flex-shrink-0" />
                  <span className="truncate max-w-[150px] sm:max-w-none">
                    {user?.fullName || user?.username}
                  </span>
                  <ChevronDown className="w-4 h-4 ml-2 flex-shrink-0" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                {!isOnProfilePage && (
                  <>
                    <DropdownMenuItem 
                      onClick={navigateToProfile}
                      data-testid="menu-profile"
                    >
                      <User className="w-4 h-4 mr-2" />
                      {t('operator.profile')}
                    </DropdownMenuItem>
                    <DropdownMenuItem 
                      onClick={navigateToProfile}
                      data-testid="menu-change-password"
                    >
                      <Lock className="w-4 h-4 mr-2" />
                      {t('profile.changePassword')}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                  </>
                )}
                <DropdownMenuItem 
                  onClick={handleLogout}
                  className="text-red-600 focus:text-red-600"
                  data-testid="menu-logout"
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  {t('common.logout')}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </header>
  );
}
