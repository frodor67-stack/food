import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/context/AuthContext";
import { PackageSearch } from "lucide-react";

const operatorLoginSchema = z.object({
  username: z.string().min(1, "Имя пользователя обязательно"),
  password: z.string().min(1, "Пароль обязателен"),
});

type OperatorLoginForm = z.infer<typeof operatorLoginSchema>;

export default function OperatorLogin() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { login } = useAuth();
  
  const form = useForm<OperatorLoginForm>({
    resolver: zodResolver(operatorLoginSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  const loginMutation = useMutation({
    mutationFn: async (data: OperatorLoginForm) => {
      return await apiRequest("/api/operator/login", "POST", { 
        username: data.username, 
        password: data.password 
      });
    },
    onSuccess: (data: any) => {
      login(data.user);
      toast({
        title: "Успешный вход",
        description: `Добро пожаловать, ${data.user.fullName || data.user.username}!`,
      });
      setLocation("/operator/orders");
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка входа",
        description: error.message || "Неверные учетные данные оператора",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: OperatorLoginForm) => {
    loginMutation.mutate(data);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-50 to-white p-4">
      <Card className="w-full max-w-md shadow-xl border-red-100">
        <CardHeader className="space-y-2 text-center pb-6">
          <div className="flex justify-center mb-2">
            <div className="w-16 h-16 bg-red-600 rounded-full flex items-center justify-center">
              <PackageSearch className="w-8 h-8 text-white" />
            </div>
          </div>
          <CardTitle className="text-2xl sm:text-3xl font-bold text-gray-900">
            Вход для оператора
          </CardTitle>
          <CardDescription className="text-sm sm:text-base text-gray-600">
            Введите учетные данные для выдачи заказов
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username" className="text-sm font-medium text-gray-900">
                Имя пользователя
              </Label>
              <Input
                id="username"
                type="text"
                placeholder="Введите имя пользователя"
                className="w-full h-11"
                data-testid="input-operator-username"
                {...form.register("username")}
              />
              {form.formState.errors.username && (
                <p className="text-sm text-red-600">{form.formState.errors.username.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-sm font-medium text-gray-900">
                Пароль
              </Label>
              <Input
                id="password"
                type="password"
                placeholder="Введите пароль"
                className="w-full h-11"
                data-testid="input-operator-password"
                {...form.register("password")}
              />
              {form.formState.errors.password && (
                <p className="text-sm text-red-600">{form.formState.errors.password.message}</p>
              )}
            </div>

            <Button
              type="submit"
              className="w-full h-11 bg-red-600 hover:bg-red-700 text-white font-medium"
              disabled={loginMutation.isPending}
              data-testid="button-operator-login"
            >
              {loginMutation.isPending ? "Вход..." : "Войти"}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <Button
              variant="link"
              onClick={() => setLocation("/")}
              className="text-red-600 hover:text-red-700"
              data-testid="link-back-to-main"
            >
              Вернуться на главную
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
