import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useLocation } from "wouter";
import { Users, UserCog, Shield } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";

export const Screen = (): JSX.Element => {
  const [, setLocation] = useLocation();
  const { t } = useLanguage();

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50 px-4 py-6">
      <Card className="w-full max-w-md border-0 shadow-none">
        <CardContent className="p-0">
          <div className="flex flex-col items-center space-y-6 sm:space-y-8">
            {/* Language Switcher - Top Right */}
            <div className="w-full flex justify-end mt-4">
              <LanguageSwitcher />
            </div>

            {/* Logo */}
            <div className="flex items-center justify-center w-20 h-20 sm:w-24 sm:h-24 bg-red-600 rounded-full">
              <img
                className="w-[21px] h-6 sm:w-[25px] sm:h-7"
                alt="Frame"
                src="/figmaAssets/frame.svg"
              />
            </div>

            {/* Headings */}
            <div className="text-center space-y-2">
              <h1 className="font-bold text-3xl sm:text-4xl text-gray-900 [font-family:'Inter',sans-serif] tracking-[0]">
                {t('screen.title')}
              </h1>
              <p className="font-normal text-base sm:text-lg text-gray-600 [font-family:'Inter',sans-serif] tracking-[0]">
                {t('screen.subtitle')}
              </p>
            </div>

            {/* Login Type Selection */}
            <div className="w-full space-y-4">
              <p className="text-center font-medium text-gray-700 [font-family:'Inter',sans-serif]">
                {t('screen.selectLoginType')}
              </p>
              
              {/* Employee Button */}
              <Button
                data-testid="button-employee-login"
                onClick={() => setLocation("/employee/login")}
                className="w-full h-16 sm:h-18 bg-white hover:bg-gray-50 text-gray-900 border-2 border-gray-200 hover:border-red-600 text-base sm:text-lg font-medium [font-family:'Inter',sans-serif] transition-all duration-200 flex items-center justify-start px-6 group"
                variant="outline"
              >
                <div className="flex items-center justify-center w-10 h-10 bg-red-100 rounded-full mr-4 group-hover:bg-red-600 transition-colors">
                  <Users className="w-5 h-5 text-red-600 group-hover:text-white transition-colors" />
                </div>
                <div className="text-left">
                  <div className="font-semibold">{t('screen.employee')}</div>
                  <div className="text-sm text-gray-500 font-normal">{t('screen.employeeDescription')}</div>
                </div>
              </Button>

              {/* Operator Button */}
              <Button
                data-testid="button-operator-login"
                onClick={() => setLocation("/operator/login")}
                className="w-full h-16 sm:h-18 bg-white hover:bg-gray-50 text-gray-900 border-2 border-gray-200 hover:border-red-600 text-base sm:text-lg font-medium [font-family:'Inter',sans-serif] transition-all duration-200 flex items-center justify-start px-6 group"
                variant="outline"
              >
                <div className="flex items-center justify-center w-10 h-10 bg-red-100 rounded-full mr-4 group-hover:bg-red-600 transition-colors">
                  <UserCog className="w-5 h-5 text-red-600 group-hover:text-white transition-colors" />
                </div>
                <div className="text-left">
                  <div className="font-semibold">{t('screen.operator')}</div>
                  <div className="text-sm text-gray-500 font-normal">{t('screen.operatorDescription')}</div>
                </div>
              </Button>

              {/* Admin Button */}
              <Button
                data-testid="button-admin-login"
                onClick={() => setLocation("/admin/login")}
                className="w-full h-16 sm:h-18 bg-white hover:bg-gray-50 text-gray-900 border-2 border-gray-200 hover:border-red-600 text-base sm:text-lg font-medium [font-family:'Inter',sans-serif] transition-all duration-200 flex items-center justify-start px-6 group"
                variant="outline"
              >
                <div className="flex items-center justify-center w-10 h-10 bg-red-100 rounded-full mr-4 group-hover:bg-red-600 transition-colors">
                  <Shield className="w-5 h-5 text-red-600 group-hover:text-white transition-colors" />
                </div>
                <div className="text-left">
                  <div className="font-semibold">{t('screen.admin')}</div>
                  <div className="text-sm text-gray-500 font-normal">{t('screen.adminDescription')}</div>
                </div>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
