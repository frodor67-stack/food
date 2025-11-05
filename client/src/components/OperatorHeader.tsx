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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { User, LogOut, Lock, ChevronDown, MapPin } from "lucide-react";
import { useLanguage } from '@/context/LanguageContext';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';

interface PickupLocation {
  id: number;
  name: string;
}

interface OperatorHeaderProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  pickupLocations?: PickupLocation[];
  selectedPickupLocationId?: string;
  onPickupLocationChange?: (value: string) => void;
}

export function OperatorHeader({ 
  title, 
  subtitle, 
  actions,
  pickupLocations,
  selectedPickupLocationId,
  onPickupLocationChange 
}: OperatorHeaderProps) {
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
        <div className="relative">
          {/* Language Switcher - верхний правый угол на мобильной версии */}
          <div className="absolute top-0 right-0 sm:hidden">
            <LanguageSwitcher />
          </div>
          
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex-1 min-w-0 pr-12 sm:pr-0">
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900 truncate">{title}</h1>
              {subtitle && (
                <p className="text-sm text-gray-600 mt-1 truncate">{subtitle}</p>
              )}
              {/* Место выдачи под именем оператора */}
              {pickupLocations && pickupLocations.length > 0 && (
                <div className="mt-2 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-gray-500 flex-shrink-0" />
                  <Select 
                    value={selectedPickupLocationId} 
                    onValueChange={onPickupLocationChange}
                  >
                    <SelectTrigger 
                      className="h-9 w-auto min-w-[200px] bg-white border-gray-300"
                      data-testid="select-pickup-location-header"
                    >
                      <SelectValue placeholder={t('order.selectPickupLocation')} />
                    </SelectTrigger>
                    <SelectContent>
                      {pickupLocations.map((location) => (
                        <SelectItem key={location.id} value={location.id.toString()}>
                          {location.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
            
            <div className="flex flex-wrap gap-2 items-center">
              {/* Additional action buttons */}
              {actions}
              
              {/* Language Switcher - только на desktop */}
              <div className="hidden sm:block">
                <LanguageSwitcher />
              </div>
              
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
      </div>
    </header>
  );
}
