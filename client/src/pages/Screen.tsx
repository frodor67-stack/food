import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/context/AuthContext";
import type { Organization } from "@shared/schema";

const employeeLoginSchema = z.object({
  organizationId: z.string().min(1, "Выберите организацию"),
  employeeId: z.string().min(1, "Введите табельный номер"),
  password: z.string().min(1, "Введите пароль"),
});

const adminLoginSchema = z.object({
  username: z.string().min(1, "Введите имя пользователя"),
  password: z.string().min(1, "Введите пароль"),
});

const employeeCheckSchema = z.object({
  employeeId: z.string().min(1, "Введите табельный номер"),
  organizationId: z.string().min(1, "Выберите организацию"),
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
type AdminLoginForm = z.infer<typeof adminLoginSchema>;
type EmployeeCheckForm = z.infer<typeof employeeCheckSchema>;
type PasswordSetupForm = z.infer<typeof passwordSetupSchema>;

export const Screen = (): JSX.Element => {
  const { toast } = useToast();
  const { login } = useAuth();
  const [isRegistering, setIsRegistering] = React.useState(false);
  const [selectedOrganization, setSelectedOrganization] = React.useState<string>("");
  const [showPasswordSetup, setShowPasswordSetup] = React.useState(false);
  const [checkedEmployee, setCheckedEmployee] = React.useState<any>(null);
  const [userStatus, setUserStatus] = React.useState<{
    exists: boolean;
    needsPasswordSetup: boolean;
    user?: any;
  } | null>(null);
  
  // Определяем режим входа: если выбран "admin" или организация не выбрана - режим администратора
  const isAdminMode = !selectedOrganization || selectedOrganization === "admin";
  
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

  const adminForm = useForm<AdminLoginForm>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  const employeeCheckForm = useForm<EmployeeCheckForm>({
    resolver: zodResolver(employeeCheckSchema),
    defaultValues: {
      employeeId: "",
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

  React.useEffect(() => {
    if (watchedEmployeeId && watchedOrganizationId && watchedEmployeeId.length >= 3) {
      const timeoutId = setTimeout(() => {
        checkUserExistsMutation.mutate({
          employeeId: watchedEmployeeId,
          organizationId: watchedOrganizationId
        });
      }, 500); // Задержка 500ms чтобы избежать частых запросов

      return () => clearTimeout(timeoutId);
    } else {
      setUserStatus(null);
    }
  }, [watchedEmployeeId, watchedOrganizationId]);

  // Сброс форм при смене режима
  React.useEffect(() => {
    if (isAdminMode) {
      employeeForm.reset();
      setUserStatus(null);
    } else {
      adminForm.reset();
    }
  }, [isAdminMode]);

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

  const adminLoginMutation = useMutation({
    mutationFn: async (data: AdminLoginForm) => {
      return await apiRequest("/api/admin/login", "POST", { 
        username: data.username, 
        password: data.password 
      });
    },
    onSuccess: (data: any) => {
      login(data.user);
      toast({
        title: "Успешный вход",
        description: `Добро пожаловать, ${data.user.username}!`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка входа",
        description: error.message || "Неверные учетные данные администратора",
        variant: "destructive",
      });
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (data: EmployeeLoginForm) => {
      const org = (organizations as Organization[]).find((o) => o.id.toString() === data.organizationId);
      const username = `${org?.code}-${data.employeeId}`;
      return await apiRequest("/api/register", "POST", { 
        username, 
        password: data.password,
        fullName: `Сотрудник ${data.employeeId}`,
        organizationId: parseInt(data.organizationId),
        employeeId: data.employeeId,
        email: null
      });
    },
    onSuccess: (data: any) => {
      toast({
        title: "Регистрация успешна",
        description: "Теперь вы можете войти в систему",
      });
      setIsRegistering(false);
      employeeForm.reset();
      setSelectedOrganization("");
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка регистрации",
        description: error.message || "Ошибка при создании аккаунта",
        variant: "destructive",
      });
    },
  });

  // Мутация для проверки табельного номера
  const checkEmployeeMutation = useMutation({
    mutationFn: async (data: EmployeeCheckForm) => {
      return await apiRequest("/api/check-employee", "POST", { 
        employeeId: data.employeeId,
        organizationId: data.organizationId
      });
    },
    onSuccess: (data: any) => {
      setCheckedEmployee(data.user);
      if (data.needsPasswordSetup) {
        setShowPasswordSetup(true);
        passwordSetupForm.setValue("employeeId", data.user.employeeId);
        toast({
          title: "Требуется установка пароля",
          description: `Добро пожаловать, ${data.user.fullName}! Установите новый пароль для входа.`,
        });
      } else {
        // Если пароль уже установлен, показываем обычную форму входа
        const org = (organizations as Organization[]).find(o => o.id === data.user.organizationId);
        if (org) {
          setSelectedOrganization(org.id.toString());
          employeeForm.setValue("organizationId", org.id.toString());
          employeeForm.setValue("employeeId", data.user.employeeId);
          toast({
            title: "Пользователь найден",
            description: `${data.user.fullName}, введите ваш пароль`,
          });
        }
      }
    },
    onError: (error: any) => {
      toast({
        title: "Пользователь не найден",
        description: error.message || "Проверьте правильность табельного номера",
        variant: "destructive",
      });
    },
  });

  // Мутация для установки пароля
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
    console.log("Submit data:", data);
    console.log("User status:", userStatus);
    
    if (userStatus?.exists) {
      if (userStatus.needsPasswordSetup) {
        // Перенаправляем на установку пароля
        setCheckedEmployee(userStatus.user);
        setShowPasswordSetup(true);
        passwordSetupForm.setValue("employeeId", userStatus.user.employeeId);
        toast({
          title: "Требуется установка пароля",
          description: `Добро пожаловать, ${userStatus.user.fullName}! Установите новый пароль для входа.`,
        });
      } else {
        // Обычный вход
        employeeLoginMutation.mutate(data);
      }
    } else if (userStatus && !userStatus.exists) {
      // Регистрация нового пользователя (только если статус проверен и пользователь не существует)
      console.log("Attempting registration");
      registerMutation.mutate(data);
    } else {
      // Если статус не проверен, сначала проверяем существование пользователя
      toast({
        title: "Ошибка",
        description: "Проверьте данные и попробуйте снова",
        variant: "destructive",
      });
    }
  };

  const onAdminSubmit = (data: AdminLoginForm) => {
    adminLoginMutation.mutate(data);
  };

  const onEmployeeCheck = (data: EmployeeCheckForm) => {
    checkEmployeeMutation.mutate(data);
  };

  const onPasswordSetup = (data: PasswordSetupForm) => {
    setPasswordMutation.mutate(data);
  };

  const handleOrganizationChange = (value: string) => {
    setSelectedOrganization(value);
    if (value !== "admin") {
      employeeForm.setValue('organizationId', value);
    }
    if (value && isRegistering) {
      setIsRegistering(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50 px-4 py-6">
      <Card className="w-full max-w-md border-0 shadow-none">
        <CardContent className="p-0">
          <div className="flex flex-col items-center space-y-4 sm:space-y-6">
            {/* Logo */}
            <div className="flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 bg-blue-600 rounded-full mt-4 sm:mt-6">
              <img
                className="w-[18px] h-5 sm:w-[21px] sm:h-6"
                alt="Frame"
                src="/figmaAssets/frame.svg"
              />
            </div>

            {/* Headings */}
            <div className="text-center space-y-1 sm:space-y-2">
              <h1 className="font-bold text-2xl sm:text-3xl text-gray-900 [font-family:'Inter',sans-serif] tracking-[0]">
                Вход в систему
              </h1>
              <p className="font-normal text-sm sm:text-base text-gray-600 [font-family:'Inter',sans-serif] tracking-[0]">
                {isAdminMode ? "Панель администратора" : "Система заказа питания"}
              </p>
            </div>

            {/* Organization Selection */}
            <div className="w-full space-y-3 sm:space-y-4">
              <div className="space-y-2">
                <Label htmlFor="organization" className="text-sm sm:text-base font-medium text-gray-900 [font-family:'Inter',sans-serif]">
                  Организация
                </Label>
                <Select value={selectedOrganization} onValueChange={handleOrganizationChange}>
                  <SelectTrigger className="w-full h-11 sm:h-12 text-sm sm:text-base [font-family:'Inter',sans-serif]">
                    <SelectValue placeholder="Выберите организацию или оставьте пустым для входа администратора" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Администратор (без организации)</SelectItem>
                    {(organizations as Organization[]).map((org) => (
                      <SelectItem key={org.id} value={org.id.toString()}>
                        {org.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Forms */}
            {isAdminMode ? (
              // Admin Form
              <form onSubmit={adminForm.handleSubmit(onAdminSubmit)} className="w-full space-y-4 sm:space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="username" className="text-sm sm:text-base font-medium text-gray-900 [font-family:'Inter',sans-serif]">
                    Имя пользователя
                  </Label>
                  <Input
                    id="username"
                    type="text"
                    placeholder="Введите имя пользователя администратора"
                    className="w-full h-11 sm:h-12 text-sm sm:text-base [font-family:'Inter',sans-serif]"
                    {...adminForm.register("username")}
                  />
                  {adminForm.formState.errors.username && (
                    <p className="text-sm text-red-600">{adminForm.formState.errors.username.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="admin-password" className="text-sm sm:text-base font-medium text-gray-900 [font-family:'Inter',sans-serif]">
                    Пароль
                  </Label>
                  <Input
                    id="admin-password"
                    type="password"
                    placeholder="Введите пароль"
                    className="w-full h-11 sm:h-12 text-sm sm:text-base [font-family:'Inter',sans-serif]"
                    {...adminForm.register("password")}
                  />
                  {adminForm.formState.errors.password && (
                    <p className="text-sm text-red-600">{adminForm.formState.errors.password.message}</p>
                  )}
                </div>

                <Button
                  type="submit"
                  className="w-full h-11 sm:h-12 bg-blue-600 hover:bg-blue-700 text-white text-sm sm:text-base font-medium [font-family:'Inter',sans-serif]"
                  disabled={adminLoginMutation.isPending}
                >
                  {adminLoginMutation.isPending ? "Вход..." : "Войти как администратор"}
                </Button>
              </form>
            ) : showPasswordSetup ? (
              // Password Setup Form
              <form onSubmit={passwordSetupForm.handleSubmit(onPasswordSetup)} className="w-full space-y-4 sm:space-y-6">
                <div className="p-3 sm:p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-blue-800 text-sm font-medium">
                    Пользователь: {checkedEmployee?.fullName}
                  </p>
                  <p className="text-blue-600 text-xs mt-1">
                    Установите новый пароль для входа в систему
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="newPassword" className="text-sm sm:text-base font-medium text-gray-900 [font-family:'Inter',sans-serif]">
                    Новый пароль
                  </Label>
                  <Input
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
                    type="submit"
                    className="w-full sm:flex-1 h-11 sm:h-12 bg-blue-600 hover:bg-blue-700 text-white text-sm sm:text-base font-medium [font-family:'Inter',sans-serif]"
                    disabled={setPasswordMutation.isPending}
                  >
                    {setPasswordMutation.isPending ? "Установка..." : "Установить пароль"}
                  </Button>
                </div>
              </form>
            ) : !selectedOrganization ? (
              // Employee ID Check Form (shown when no organization selected)
              <form onSubmit={employeeCheckForm.handleSubmit(onEmployeeCheck)} className="w-full space-y-4 sm:space-y-6">
                <div className="p-3 sm:p-4 bg-green-50 border border-green-200 rounded-lg">
                  <p className="text-green-800 text-sm font-medium">
                    Новый пользователь?
                  </p>
                  <p className="text-green-600 text-xs mt-1">
                    Выберите организацию и введите табельный номер
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="check-organization" className="text-sm sm:text-base font-medium text-gray-900 [font-family:'Inter',sans-serif]">
                    Организация
                  </Label>
                  <Select value={employeeCheckForm.watch("organizationId") || ""} onValueChange={(value) => employeeCheckForm.setValue("organizationId", value)}>
                    <SelectTrigger className="w-full h-11 sm:h-12 text-sm sm:text-base [font-family:'Inter',sans-serif]">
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
                  {employeeCheckForm.formState.errors.organizationId && (
                    <p className="text-sm text-red-600">{employeeCheckForm.formState.errors.organizationId.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="check-employeeId" className="text-sm sm:text-base font-medium text-gray-900 [font-family:'Inter',sans-serif]">
                    Табельный номер
                  </Label>
                  <Input
                    id="check-employeeId"
                    type="text"
                    placeholder="Введите ваш табельный номер"
                    className="w-full h-11 sm:h-12 text-sm sm:text-base [font-family:'Inter',sans-serif]"
                    {...employeeCheckForm.register("employeeId")}
                  />
                  {employeeCheckForm.formState.errors.employeeId && (
                    <p className="text-sm text-red-600">{employeeCheckForm.formState.errors.employeeId.message}</p>
                  )}
                </div>

                <Button
                  type="submit"
                  className="w-full h-11 sm:h-12 bg-green-600 hover:bg-green-700 text-white text-sm sm:text-base font-medium [font-family:'Inter',sans-serif]"
                  disabled={checkEmployeeMutation.isPending}
                >
                  {checkEmployeeMutation.isPending ? "Проверка..." : "Проверить табельный номер"}
                </Button>

                <div className="text-center">
                  <p className="text-sm text-gray-600">
                    Уже зарегистрированы?{" "}
                    <button
                      type="button"
                      className="text-blue-600 hover:text-blue-700 font-medium"
                      onClick={() => setSelectedOrganization("existing")}
                    >
                      Войти в систему
                    </button>
                  </p>
                </div>
              </form>
            ) : (
              // Employee Login Form
              <form onSubmit={employeeForm.handleSubmit(onEmployeeSubmit)} className="w-full space-y-4 sm:space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="employeeId" className="text-sm sm:text-base font-medium text-gray-900 [font-family:'Inter',sans-serif]">
                    Табельный номер
                  </Label>
                  <Input
                    id="employeeId"
                    type="text"
                    placeholder="Введите табельный номер"
                    className="w-full h-11 sm:h-12 text-sm sm:text-base [font-family:'Inter',sans-serif]"
                    {...employeeForm.register("employeeId")}
                  />
                  {employeeForm.formState.errors.employeeId && (
                    <p className="text-sm text-red-600">{employeeForm.formState.errors.employeeId.message}</p>
                  )}
                </div>

                {/* Показывать поле пароля только если пользователь существует и пароль установлен */}
                {userStatus?.exists && !userStatus?.needsPasswordSetup && (
                  <div className="space-y-2">
                    <Label htmlFor="employee-password" className="text-sm sm:text-base font-medium text-gray-900 [font-family:'Inter',sans-serif]">
                      Пароль
                    </Label>
                    <Input
                      id="employee-password"
                      type="password"
                      placeholder="Введите пароль"
                      className="w-full h-11 sm:h-12 text-sm sm:text-base [font-family:'Inter',sans-serif]"
                      {...employeeForm.register("password")}
                    />
                    {employeeForm.formState.errors.password && (
                      <p className="text-sm text-red-600">{employeeForm.formState.errors.password.message}</p>
                    )}
                  </div>
                )}

                {/* Информация о статусе пользователя */}
                {userStatus && watchedEmployeeId && watchedOrganizationId && (
                  <div className={`p-3 rounded-lg border ${
                    userStatus.exists 
                      ? userStatus.needsPasswordSetup 
                        ? "bg-orange-50 border-orange-200" 
                        : "bg-green-50 border-green-200"
                      : "bg-blue-50 border-blue-200"
                  }`}>
                    <p className={`text-sm font-medium ${
                      userStatus.exists 
                        ? userStatus.needsPasswordSetup 
                          ? "text-orange-800" 
                          : "text-green-800"
                        : "text-blue-800"
                    }`}>
                      {userStatus.exists 
                        ? userStatus.needsPasswordSetup 
                          ? `${userStatus.user?.fullName} - требуется установка пароля`
                          : `${userStatus.user?.fullName} - введите пароль для входа`
                        : "Новый пользователь - будет создана регистрация"
                      }
                    </p>
                  </div>
                )}

                <Button
                  type="submit"
                  className={`w-full h-11 sm:h-12 text-white text-sm sm:text-base font-medium [font-family:'Inter',sans-serif] ${
                    userStatus?.exists 
                      ? userStatus?.needsPasswordSetup 
                        ? "bg-orange-600 hover:bg-orange-700" 
                        : "bg-green-600 hover:bg-green-700"
                      : "bg-blue-600 hover:bg-blue-700"
                  }`}
                  disabled={employeeLoginMutation.isPending || registerMutation.isPending}
                >
                  {employeeLoginMutation.isPending || registerMutation.isPending 
                    ? userStatus?.exists 
                      ? userStatus?.needsPasswordSetup 
                        ? "Установка пароля..." 
                        : "Вход..."
                      : "Регистрация..."
                    : userStatus?.exists 
                      ? userStatus?.needsPasswordSetup 
                        ? "Установить пароль" 
                        : "Войти"
                      : "Зарегистрироваться"
                  }
                </Button>
              </form>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};