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

const adminLoginSchema = z.object({
  username: z.string().min(1, "Введите имя пользователя"),
  password: z.string().min(1, "Введите пароль"),
});

type AdminLoginForm = z.infer<typeof adminLoginSchema>;

export const AdminLogin = (): JSX.Element => {
  const { toast } = useToast();
  const { login } = useAuth();
  const [, setLocation] = useLocation();

  const adminForm = useForm<AdminLoginForm>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: {
      username: "",
      password: "",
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

  const onAdminSubmit = (data: AdminLoginForm) => {
    adminLoginMutation.mutate(data);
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
                Вход администратора
              </h1>
              <p className="font-normal text-sm sm:text-base text-gray-600 [font-family:'Inter',sans-serif] tracking-[0]">
                Панель управления системой
              </p>
            </div>

            {/* Admin Form */}
            <form onSubmit={adminForm.handleSubmit(onAdminSubmit)} className="w-full space-y-4 sm:space-y-6">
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
                  {...adminForm.register("username")}
                />
                {adminForm.formState.errors.username && (
                  <p className="text-sm text-red-600">{adminForm.formState.errors.username.message}</p>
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
                  {...adminForm.register("password")}
                />
                {adminForm.formState.errors.password && (
                  <p className="text-sm text-red-600">{adminForm.formState.errors.password.message}</p>
                )}
              </div>

              <Button
                data-testid="button-submit"
                type="submit"
                className="w-full h-11 sm:h-12 bg-red-600 hover:bg-red-700 text-white text-sm sm:text-base font-medium [font-family:'Inter',sans-serif]"
                disabled={adminLoginMutation.isPending}
              >
                {adminLoginMutation.isPending ? "Вход..." : "Войти"}
              </Button>
            </form>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
