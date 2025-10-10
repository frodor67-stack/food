import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/context/AuthContext";
import { useLocation } from "wouter";
import type { Organization } from "@shared/schema";
import { ArrowLeft } from "lucide-react";
import { useState, useEffect } from "react";

const employeeLoginSchema = z.object({
  organizationId: z.string().min(1, "Выберите организацию"),
  employeeId: z.string().min(1, "Введите табельный номер"),
  password: z.string().min(1, "Введите пароль"),
});

const passwordSetupSchema = z.object({
  employeeId: z.string().min(1, "Табельный номер обязателен"),
  newPassword: z.string().min(6, "Пароль должен содержать минимум 6 символов"),
  confirmPassword: z.string().min(1, "Подтвердите пароль"),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Пароли не совпадают",
  path: ["confirmPassword"],
});

type EmployeeLoginForm = z.infer<typeof employeeLoginSchema>;
type PasswordSetupForm = z.infer<typeof passwordSetupSchema>;

export const EmployeeLogin = (): JSX.Element => {
  const { toast } = useToast();
  const { login } = useAuth();
  const [, setLocation] = useLocation();
  const [showPasswordSetup, setShowPasswordSetup] = useState(false);
  const [checkedEmployee, setCheckedEmployee] = useState<any>(null);
  const [userStatus, setUserStatus] = useState<{
    exists: boolean;
    needsPasswordSetup: boolean;
    user?: any;
  } | null>(null);
  
  // Загружаем список организаций
  const { data: organizations = [] } = useQuery({
    queryKey: ['/api/organizations'],
  });

  const employeeForm = useForm<EmployeeLoginForm>({
    resolver: zodResolver(employeeLoginSchema),
    defaultValues: {
      organizationId: "",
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

  // Мутация для автоматической проверки статуса пользователя
  const checkUserExistsMutation = useMutation({
    mutationFn: async (data: { employeeId: string; organizationId: string }) => {
      return await apiRequest("/api/check-user-exists", "POST", data);
    },
    onSuccess: (data: any) => {
      setUserStatus(data);
    },
    onError: () => {
      setUserStatus({ exists: false, needsPasswordSetup: false });
    },
  });

  // Автоматическая проверка при изменении данных в форме
  const watchedEmployeeId = employeeForm.watch("employeeId");
  const watchedOrganizationId = employeeForm.watch("organizationId");

  useEffect(() => {
    if (watchedEmployeeId && watchedOrganizationId && watchedEmployeeId.length >= 3) {
      const timeoutId = setTimeout(() => {
        checkUserExistsMutation.mutate({
          employeeId: watchedEmployeeId,
          organizationId: watchedOrganizationId
        });
      }, 500);

      return () => clearTimeout(timeoutId);
    } else {
      setUserStatus(null);
    }
  }, [watchedEmployeeId, watchedOrganizationId]);

  const employeeLoginMutation = useMutation({
    mutationFn: async (data: EmployeeLoginForm) => {
      const org = (organizations as Organization[]).find((o) => o.id.toString() === data.organizationId);
      const username = `${org?.code}-${data.employeeId}`;
      return await apiRequest("/api/login", "POST", { 
        username, 
        password: data.password 
      });
    },
    onSuccess: (data: any) => {
      login(data.user);
      toast({
        title: "Успешный вход",
        description: "Добро пожаловать в систему!",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка входа",
        description: error.message || "Неверные учетные данные",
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
        title: "Пароль установлен",
        description: "Добро пожаловать в систему!",
      });
      setShowPasswordSetup(false);
      setCheckedEmployee(null);
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка установки пароля",
        description: error.message || "Попробуйте еще раз",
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
          title: "Требуется установка пароля",
          description: `Добро пожаловать, ${userStatus.user.fullName}! Установите новый пароль для входа.`,
        });
      } else {
        employeeLoginMutation.mutate(data);
      }
    } else if (userStatus && !userStatus.exists) {
      toast({
        title: "Пользователь не найден",
        description: "Обратитесь к администратору для создания учетной записи",
        variant: "destructive",
      });
    } else {
      toast({
        title: "Ошибка",
        description: "Проверьте данные и попробуйте снова",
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
            {/* Back Button */}
            <div className="w-full flex justify-start mt-4">
              <Button
                data-testid="button-back"
                variant="ghost"
                onClick={() => setLocation("/")}
                className="text-gray-600 hover:text-gray-900"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Назад
              </Button>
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
                Вход для сотрудника
              </h1>
              <p className="font-normal text-sm sm:text-base text-gray-600 [font-family:'Inter',sans-serif] tracking-[0]">
                Заказ питания
              </p>
            </div>

            {/* Forms */}
            {showPasswordSetup ? (
              // Password Setup Form
              <form onSubmit={passwordSetupForm.handleSubmit(onPasswordSetup)} className="w-full space-y-4 sm:space-y-6">
                <div className="p-3 sm:p-4 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-red-800 text-sm font-medium">
                    Пользователь: {checkedEmployee?.fullName}
                  </p>
                  <p className="text-red-600 text-xs mt-1">
                    Установите новый пароль для входа в систему
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="newPassword" className="text-sm sm:text-base font-medium text-gray-900 [font-family:'Inter',sans-serif]">
                    Новый пароль
                  </Label>
                  <Input
                    data-testid="input-new-password"
                    id="newPassword"
                    type="password"
                    placeholder="Минимум 6 символов"
                    className="w-full h-11 sm:h-12 text-sm sm:text-base [font-family:'Inter',sans-serif]"
                    {...passwordSetupForm.register("newPassword")}
                  />
                  {passwordSetupForm.formState.errors.newPassword && (
                    <p className="text-sm text-red-600">{passwordSetupForm.formState.errors.newPassword.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirmPassword" className="text-sm sm:text-base font-medium text-gray-900 [font-family:'Inter',sans-serif]">
                    Подтвердите пароль
                  </Label>
                  <Input
                    data-testid="input-confirm-password"
                    id="confirmPassword"
                    type="password"
                    placeholder="Повторите пароль"
                    className="w-full h-11 sm:h-12 text-sm sm:text-base [font-family:'Inter',sans-serif]"
                    {...passwordSetupForm.register("confirmPassword")}
                  />
                  {passwordSetupForm.formState.errors.confirmPassword && (
                    <p className="text-sm text-red-600">{passwordSetupForm.formState.errors.confirmPassword.message}</p>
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
                    Отмена
                  </Button>
                  <Button
                    data-testid="button-set-password"
                    type="submit"
                    className="w-full sm:flex-1 h-11 sm:h-12 bg-red-600 hover:bg-red-700 text-white text-sm sm:text-base font-medium [font-family:'Inter',sans-serif]"
                    disabled={setPasswordMutation.isPending}
                  >
                    {setPasswordMutation.isPending ? "Установка..." : "Установить пароль"}
                  </Button>
                </div>
              </form>
            ) : (
              // Employee Login Form
              <form onSubmit={employeeForm.handleSubmit(onEmployeeSubmit)} className="w-full space-y-4 sm:space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="organizationId" className="text-sm sm:text-base font-medium text-gray-900 [font-family:'Inter',sans-serif]">
                    Организация
                  </Label>
                  <Select 
                    value={employeeForm.watch("organizationId")} 
                    onValueChange={(value) => employeeForm.setValue("organizationId", value)}
                  >
                    <SelectTrigger data-testid="select-organization" className="w-full h-11 sm:h-12 text-sm sm:text-base [font-family:'Inter',sans-serif]">
                      <SelectValue placeholder="Выберите вашу организацию" />
                    </SelectTrigger>
                    <SelectContent>
                      {(organizations as Organization[]).map((org) => (
                        <SelectItem key={org.id} value={org.id.toString()}>
                          {org.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {employeeForm.formState.errors.organizationId && (
                    <p className="text-sm text-red-600">{employeeForm.formState.errors.organizationId.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="employeeId" className="text-sm sm:text-base font-medium text-gray-900 [font-family:'Inter',sans-serif]">
                    Табельный номер
                  </Label>
                  <Input
                    data-testid="input-employee-id"
                    id="employeeId"
                    type="text"
                    placeholder="Введите ваш табельный номер"
                    className="w-full h-11 sm:h-12 text-sm sm:text-base [font-family:'Inter',sans-serif]"
                    {...employeeForm.register("employeeId")}
                  />
                  {employeeForm.formState.errors.employeeId && (
                    <p className="text-sm text-red-600">{employeeForm.formState.errors.employeeId.message}</p>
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
                          ? `${userStatus.user?.fullName} - требуется установка пароля`
                          : `${userStatus.user?.fullName} - пользователь найден`
                        : "Пользователь не найден - обратитесь к администратору"}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password" className="text-sm sm:text-base font-medium text-gray-900 [font-family:'Inter',sans-serif]">
                    Пароль
                  </Label>
                  <Input
                    data-testid="input-password"
                    id="password"
                    type="password"
                    placeholder="Введите пароль"
                    className="w-full h-11 sm:h-12 text-sm sm:text-base [font-family:'Inter',sans-serif]"
                    {...employeeForm.register("password")}
                  />
                  {employeeForm.formState.errors.password && (
                    <p className="text-sm text-red-600">{employeeForm.formState.errors.password.message}</p>
                  )}
                </div>

                <Button
                  data-testid="button-submit"
                  type="submit"
                  className="w-full h-11 sm:h-12 bg-red-600 hover:bg-red-700 text-white text-sm sm:text-base font-medium [font-family:'Inter',sans-serif]"
                  disabled={employeeLoginMutation.isPending || (userStatus ? !userStatus.exists : false)}
                >
                  {employeeLoginMutation.isPending ? "Вход..." : "Войти"}
                </Button>
              </form>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
