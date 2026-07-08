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
import { ArrowLeft, Shield } from "lucide-react";

const superAdminLoginSchema = z.object({
  username: z.string().min(1, "Введите имя пользователя"),
  password: z.string().min(1, "Введите пароль"),
});

type SuperAdminLoginForm = z.infer<typeof superAdminLoginSchema>;

export const SuperAdminLogin = (): JSX.Element => {
  const { toast } = useToast();
  const { login } = useAuth();
  const [, setLocation] = useLocation();

  const form = useForm<SuperAdminLoginForm>({
    resolver: zodResolver(superAdminLoginSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  const loginMutation = useMutation({
    mutationFn: async (data: SuperAdminLoginForm) => {
      return await apiRequest("/api/superadmin/login", "POST", { 
        username: data.username, 
        password: data.password 
      });
    },
    onSuccess: (data: any) => {
      login(data.user);
      setLocation("/superadmin/users");
      toast({
        title: "Успешный вход",
        description: `Добро пожаловать, ${data.user.username}!`,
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

  const onSubmit = (data: SuperAdminLoginForm) => {
    loginMutation.mutate(data);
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
            <div className="flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 bg-purple-600 rounded-full">
              <Shield className="w-8 h-8 sm:w-10 sm:h-10 text-white" />
            </div>

            {/* Headings */}
            <div className="text-center space-y-1 sm:space-y-2">
              <h1 className="font-bold text-2xl sm:text-3xl text-gray-900 [font-family:'Inter',sans-serif] tracking-[0]">
                Вход СуперАдмина
              </h1>
              <p className="font-normal text-sm sm:text-base text-gray-600 [font-family:'Inter',sans-serif] tracking-[0]">
                Управление всей системой
              </p>
            </div>

            {/* Form */}
            <form onSubmit={form.handleSubmit(onSubmit)} className="w-full space-y-4 sm:space-y-6">
              <div className="space-y-2">
                <Label htmlFor="username" className="text-sm sm:text-base font-medium text-gray-900 [font-family:'Inter',sans-serif]">
                  Имя пользователя
                </Label>
                <Input
                  data-testid="input-username"
                  id="username"
                  type="text"
                  placeholder="Введите имя пользователя"
                  className="w-full h-11 sm:h-12 text-sm sm:text-base [font-family:'Inter',sans-serif]"
                  {...form.register("username")}
                />
                {form.formState.errors.username && (
                  <p className="text-sm text-red-600">{form.formState.errors.username.message}</p>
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
                  {...form.register("password")}
                />
                {form.formState.errors.password && (
                  <p className="text-sm text-red-600">{form.formState.errors.password.message}</p>
                )}
              </div>

              <Button
                data-testid="button-login"
                type="submit"
                disabled={loginMutation.isPending}
                className="w-full h-11 sm:h-12 bg-purple-600 hover:bg-purple-700 text-white font-medium text-sm sm:text-base [font-family:'Inter',sans-serif]"
              >
                {loginMutation.isPending ? "Вход..." : "Войти"}
              </Button>
            </form>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
