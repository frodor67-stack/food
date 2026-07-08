import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/context/AuthContext";
import { useLocation } from "wouter";
import { ArrowLeft } from "lucide-react";
import { useState, useEffect } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";

const employeeLoginSchema = z.object({
  employeeId: z.string().min(1, "validation.required"),
  password: z.string().min(1, "validation.required"),
});

const passwordSetupSchema = z.object({
  employeeId: z.string().min(1, "validation.required"),
  newPassword: z.string()
    .min(6, "validation.passwordTooShort")
    .refine((val) => val !== "123456", {
      message: "validation.forbidden123456",
    }),
  confirmPassword: z.string().min(1, "validation.required"),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "validation.passwordsNotMatch",
  path: ["confirmPassword"],
});

type EmployeeLoginForm = z.infer<typeof employeeLoginSchema>;
type PasswordSetupForm = z.infer<typeof passwordSetupSchema>;

export const EmployeeLogin = (): JSX.Element => {
  const { toast } = useToast();
  const { login } = useAuth();
  const [, setLocation] = useLocation();
  const { t } = useLanguage();
  const [showPasswordSetup, setShowPasswordSetup] = useState(false);
  const [checkedEmployee, setCheckedEmployee] = useState<any>(null);
  const [userStatus, setUserStatus] = useState<{
    exists: boolean;
    needsPasswordSetup: boolean;
    user?: any;
  } | null>(null);
  
  const employeeForm = useForm<EmployeeLoginForm>({
    resolver: zodResolver(employeeLoginSchema),
    defaultValues: {
      employeeId: "",
      password: "",
    },
  });

  const passwordSetupForm = useForm<PasswordSetupForm>({
    resolver: zodResolver(passwordSetupSchema),
    defaultValues: {
      employeeId: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const checkUserExistsMutation = useMutation({
    mutationFn: async (data: { employeeId: string }) => {
      return await apiRequest("/api/check-user-exists", "POST", data);
    },
    onSuccess: (data: any) => {
      setUserStatus(data);
    },
    onError: () => {
      setUserStatus({ exists: false, needsPasswordSetup: false });
    },
  });

  const watchedEmployeeId = employeeForm.watch("employeeId");

  useEffect(() => {
    if (watchedEmployeeId && watchedEmployeeId.length >= 3) {
      const timeoutId = setTimeout(() => {
        checkUserExistsMutation.mutate({
          employeeId: watchedEmployeeId
        });
      }, 500);

      return () => clearTimeout(timeoutId);
    } else {
      setUserStatus(null);
    }
  }, [watchedEmployeeId]);

  const employeeLoginMutation = useMutation({
    mutationFn: async (data: EmployeeLoginForm) => {
      return await apiRequest("/api/login", "POST", { 
        username: data.employeeId, 
        password: data.password 
      });
    },
    onSuccess: (data: any) => {
      login(data.user);
      toast({
        title: t('auth.loginSuccess'),
        description: t('auth.welcomeBack'),
      });
    },
    onError: (error: any) => {
      toast({
        title: t('messages.error'),
        description: error.message || t('validation.invalidCredentials'),
        variant: "destructive",
      });
    },
  });


  const setPasswordMutation = useMutation({
    mutationFn: async (data: PasswordSetupForm) => {
      return await apiRequest("/api/set-password", "POST", { 
        employeeId: data.employeeId,
        newPassword: data.newPassword
      });
    },
    onSuccess: (data: any) => {
      login(data.user);
      toast({
        title: t('messages.success'),
        description: t('auth.welcomeBack'),
      });
      setShowPasswordSetup(false);
      setCheckedEmployee(null);
    },
    onError: (error: any) => {
      toast({
        title: t('messages.error'),
        description: error.message || t('messages.errorOccurred'),
        variant: "destructive",
      });
    },
  });

  const onEmployeeSubmit = (data: EmployeeLoginForm) => {
    if (userStatus?.exists) {
      if (userStatus.needsPasswordSetup) {
        setCheckedEmployee(userStatus.user);
        setShowPasswordSetup(true);
        passwordSetupForm.setValue("employeeId", userStatus.user.employeeId);
        toast({
          title: t('auth.setupPassword'),
          description: `${t('employee.welcome')}, ${userStatus.user.fullName}!`,
        });
      } else {
        employeeLoginMutation.mutate(data);
      }
    } else if (userStatus && !userStatus.exists) {
      toast({
        title: t('messages.error'),
        description: t('validation.invalidCredentials'),
        variant: "destructive",
      });
    } else {
      toast({
        title: t('messages.error'),
        description: t('messages.errorOccurred'),
        variant: "destructive",
      });
    }
  };

  const onPasswordSetup = (data: PasswordSetupForm) => {
    setPasswordMutation.mutate(data);
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50 px-4 py-6">
      <Card className="w-full max-w-md border-0 shadow-none">
        <CardContent className="p-0">
          <div className="flex flex-col items-center space-y-4 sm:space-y-6">
            {/* Back Button and Language Switcher */}
            <div className="w-full flex justify-between items-center mt-4">
              <Button
                data-testid="button-back"
                variant="ghost"
                onClick={() => setLocation("/")}
                className="text-gray-600 hover:text-gray-900"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                {t('common.back')}
              </Button>
              <LanguageSwitcher />
            </div>

            {/* Logo */}
            <div className="flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 bg-red-600 rounded-full">
              <img
                className="w-[18px] h-5 sm:w-[21px] sm:h-6"
                alt="Frame"
                src="/figmaAssets/frame.svg"
              />
            </div>

            {/* Headings */}
            <div className="text-center space-y-1 sm:space-y-2">
              <h1 className="font-bold text-2xl sm:text-3xl text-gray-900 [font-family:'Inter',sans-serif] tracking-[0]">
                {t('auth.employeeLogin')}
              </h1>
              <p className="font-normal text-sm sm:text-base text-gray-600 [font-family:'Inter',sans-serif] tracking-[0]">
                {t('employee.orderFood')}
              </p>
            </div>

            {/* Forms */}
            {showPasswordSetup ? (
              // Password Setup Form
              <form onSubmit={passwordSetupForm.handleSubmit(onPasswordSetup)} className="w-full space-y-4 sm:space-y-6">
                <div className="p-3 sm:p-4 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-red-800 text-sm font-medium">
                    {t('common.user')}: {checkedEmployee?.fullName}
                  </p>
                  <p className="text-red-600 text-xs mt-1">
                    {t('auth.setupPassword')}
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="newPassword" className="text-sm sm:text-base font-medium text-gray-900 [font-family:'Inter',sans-serif]">
                    {t('auth.newPassword')}
                  </Label>
                  <Input
                    data-testid="input-new-password"
                    id="newPassword"
                    type="password"
                    placeholder={t('validation.passwordTooShort')}
                    className="w-full h-11 sm:h-12 text-sm sm:text-base [font-family:'Inter',sans-serif]"
                    {...passwordSetupForm.register("newPassword")}
                  />
                  {passwordSetupForm.formState.errors.newPassword && (
                    <p className="text-sm text-red-600">{t(passwordSetupForm.formState.errors.newPassword.message || '')}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirmPassword" className="text-sm sm:text-base font-medium text-gray-900 [font-family:'Inter',sans-serif]">
                    {t('auth.confirmPassword')}
                  </Label>
                  <Input
                    data-testid="input-confirm-password"
                    id="confirmPassword"
                    type="password"
                    placeholder={t('auth.confirmPassword')}
                    className="w-full h-11 sm:h-12 text-sm sm:text-base [font-family:'Inter',sans-serif]"
                    {...passwordSetupForm.register("confirmPassword")}
                  />
                  {passwordSetupForm.formState.errors.confirmPassword && (
                    <p className="text-sm text-red-600">{t(passwordSetupForm.formState.errors.confirmPassword.message || '')}</p>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-3">
                  <Button
                    data-testid="button-cancel"
                    type="button"
                    variant="outline"
                    className="w-full sm:flex-1 h-11 sm:h-12 text-sm sm:text-base [font-family:'Inter',sans-serif]"
                    onClick={() => {
                      setShowPasswordSetup(false);
                      setCheckedEmployee(null);
                      passwordSetupForm.reset();
                    }}
                  >
                    {t('common.cancel')}
                  </Button>
                  <Button
                    data-testid="button-set-password"
                    type="submit"
                    className="w-full sm:flex-1 h-11 sm:h-12 bg-red-600 hover:bg-red-700 text-white text-sm sm:text-base font-medium [font-family:'Inter',sans-serif]"
                    disabled={setPasswordMutation.isPending}
                  >
                    {setPasswordMutation.isPending ? `${t('common.loading')}` : t('auth.setupPassword')}
                  </Button>
                </div>
              </form>
            ) : (
              // Employee Login Form
              <form onSubmit={employeeForm.handleSubmit(onEmployeeSubmit)} className="w-full space-y-4 sm:space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="employeeId" className="text-sm sm:text-base font-medium text-gray-900 [font-family:'Inter',sans-serif]">
                    {t('auth.employeeId')}
                  </Label>
                  <Input
                    data-testid="input-employee-id"
                    id="employeeId"
                    type="text"
                    placeholder={t('auth.enterEmployeeId')}
                    className="w-full h-11 sm:h-12 text-sm sm:text-base [font-family:'Inter',sans-serif]"
                    {...employeeForm.register("employeeId")}
                  />
                  {employeeForm.formState.errors.employeeId && (
                    <p className="text-sm text-red-600">{t(employeeForm.formState.errors.employeeId.message || '')}</p>
                  )}
                  
                  {/* Status indicator */}
                  {userStatus && (
                    <div className={`text-sm p-2 rounded ${
                      userStatus.exists 
                        ? userStatus.needsPasswordSetup 
                          ? "bg-yellow-50 text-yellow-700" 
                          : "bg-green-50 text-green-700"
                        : "bg-red-50 text-red-700"
                    }`}>
                      {userStatus.exists 
                        ? userStatus.needsPasswordSetup 
                          ? `${userStatus.user?.fullName} - ${t('auth.setupPassword')}`
                          : `${userStatus.user?.fullName}`
                        : t('validation.invalidCredentials')}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password" className="text-sm sm:text-base font-medium text-gray-900 [font-family:'Inter',sans-serif]">
                    {t('auth.password')}
                  </Label>
                  <Input
                    data-testid="input-password"
                    id="password"
                    type="password"
                    placeholder={t('auth.enterPassword')}
                    className="w-full h-11 sm:h-12 text-sm sm:text-base [font-family:'Inter',sans-serif]"
                    {...employeeForm.register("password")}
                  />
                  {employeeForm.formState.errors.password && (
                    <p className="text-sm text-red-600">{t(employeeForm.formState.errors.password.message || '')}</p>
                  )}
                </div>

                <Button
                  data-testid="button-submit"
                  type="submit"
                  className="w-full h-11 sm:h-12 bg-red-600 hover:bg-red-700 text-white text-sm sm:text-base font-medium [font-family:'Inter',sans-serif]"
                  disabled={employeeLoginMutation.isPending || (userStatus ? !userStatus.exists : false)}
                >
                  {employeeLoginMutation.isPending ? `${t('common.loading')}` : t('auth.loginButton')}
                </Button>
              </form>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
