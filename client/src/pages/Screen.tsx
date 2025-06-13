import React from "react";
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
import { useLocation } from "wouter";

const loginSchema = z.object({
  organization: z.string().min(1, "Введите организацию"),
  employeeId: z.string().min(1, "Введите табельный номер"),
  password: z.string().min(1, "Введите пароль"),
});

type LoginForm = z.infer<typeof loginSchema>;

export const Screen = (): JSX.Element => {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [isRegistering, setIsRegistering] = React.useState(false);
  
  const form = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      organization: "",
      employeeId: "",
      password: "",
    },
  });

  const loginMutation = useMutation({
    mutationFn: async (data: LoginForm) => {
      const username = `${data.organization}-${data.employeeId}`;
      return apiRequest("/api/login", "POST", { 
        username, 
        password: data.password 
      });
    },
    onSuccess: (data: any) => {
      toast({
        title: "Успешный вход",
        description: `Добро пожаловать, ${data.user.username}!`,
      });
      // Перенаправляем на страницу заказа
      setLocation("/create-order");
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка входа",
        description: error.message || "Неверные учетные данные",
        variant: "destructive",
      });
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (data: LoginForm) => {
      const username = `${data.organization}-${data.employeeId}`;
      return apiRequest("/api/register", "POST", { 
        username, 
        password: data.password 
      });
    },
    onSuccess: (data: any) => {
      toast({
        title: "Регистрация успешна",
        description: "Теперь вы можете войти в систему",
      });
      setIsRegistering(false);
      form.reset();
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка регистрации",
        description: error.message || "Произошла ошибка при регистрации",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: LoginForm) => {
    if (isRegistering) {
      registerMutation.mutate(data);
    } else {
      loginMutation.mutate(data);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <Card className="w-[448px] border-0 shadow-none">
        <CardContent className="p-0">
          <div className="flex flex-col items-center space-y-6">
            {/* Logo */}
            <div className="flex items-center justify-center w-20 h-20 bg-blue-600 rounded-full mt-6">
              <img
                className="w-[21px] h-6"
                alt="Frame"
                src="/figmaAssets/frame.svg"
              />
            </div>

            {/* Headings */}
            <div className="text-center space-y-2">
              <h1 className="font-bold text-3xl text-gray-900 [font-family:'Inter',sans-serif] tracking-[0]">
                Вход в систему
              </h1>
              <p className="font-normal text-base text-gray-600 [font-family:'Inter',sans-serif] tracking-[0]">
                Система заказа питания
              </p>
            </div>

            {/* Form */}
            <form onSubmit={form.handleSubmit(onSubmit)} className="w-full space-y-6 mt-8">
              {/* Organization field */}
              <div className="space-y-2">
                <Label
                  htmlFor="organization"
                  className="font-medium text-sm text-gray-700 [font-family:'Roboto',Helvetica] tracking-[0]"
                >
                  Организация
                </Label>
                <Input
                  id="organization"
                  {...form.register("organization")}
                  className="h-[47px] rounded-lg border-gray-300"
                />
                {form.formState.errors.organization && (
                  <p className="text-red-500 text-sm">{form.formState.errors.organization.message}</p>
                )}
              </div>

              {/* Employee ID field */}
              <div className="space-y-2">
                <Label
                  htmlFor="employeeId"
                  className="font-medium text-sm text-gray-700 [font-family:'Roboto',Helvetica] tracking-[0]"
                >
                  Табельный номер
                </Label>
                <div className="flex">
                  <div className="flex items-center justify-center w-[39px] h-[50px] bg-gray-50 rounded-l-lg border border-gray-300 border-r-0">
                    <span className="text-gray-600 text-sm [font-family:'Roboto',Helvetica] tracking-[0]">
                      ---
                    </span>
                  </div>
                  <Input
                    id="employeeId"
                    {...form.register("employeeId")}
                    placeholder="0000"
                    className="h-[50px] rounded-l-none rounded-r-lg border-gray-300 pl-3 [font-family:'Roboto',Helvetica] text-[#adaebc]"
                  />
                </div>
                {form.formState.errors.employeeId && (
                  <p className="text-red-500 text-sm">{form.formState.errors.employeeId.message}</p>
                )}
              </div>

              {/* Password field */}
              <div className="space-y-2">
                <Label
                  htmlFor="password"
                  className="font-medium text-sm text-gray-700 [font-family:'Roboto',Helvetica] tracking-[0]"
                >
                  Пароль
                </Label>
                <Input
                  id="password"
                  type="password"
                  {...form.register("password")}
                  placeholder="Введите пароль"
                  className="h-[50px] rounded-lg border-gray-300 pl-3 [font-family:'Roboto',Helvetica] text-[#adaebc]"
                />
                {form.formState.errors.password && (
                  <p className="text-red-500 text-sm">{form.formState.errors.password.message}</p>
                )}
              </div>

              {/* Submit button */}
              <Button 
                type="submit"
                disabled={loginMutation.isPending || registerMutation.isPending}
                className="w-full h-12 bg-blue-600 hover:bg-blue-700 rounded-lg font-medium text-base [font-family:'Roboto',Helvetica] tracking-[0] disabled:opacity-50"
              >
                {loginMutation.isPending || registerMutation.isPending 
                  ? (isRegistering ? "Регистрация..." : "Вход...") 
                  : (isRegistering ? "Зарегистрироваться" : "Войти")
                }
              </Button>

              {/* Toggle registration mode */}
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => setIsRegistering(!isRegistering)}
                  className="text-sm text-blue-600 hover:text-blue-700 underline [font-family:'Roboto',Helvetica]"
                >
                  {isRegistering ? "Уже есть аккаунт? Войти" : "Нет аккаунта? Зарегистрироваться"}
                </button>
              </div>
            </form>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
