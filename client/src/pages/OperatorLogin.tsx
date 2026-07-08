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
import { useLanguage } from "@/context/LanguageContext";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";

const operatorLoginSchema = z.object({
  username: z.string().min(1, "validation.required"),
  password: z.string().min(1, "validation.required"),
});

type OperatorLoginForm = z.infer<typeof operatorLoginSchema>;

export default function OperatorLogin() {
  const { toast } = useToast();
  const { login } = useAuth();
  const [, setLocation] = useLocation();
  const { t } = useLanguage();

  const operatorForm = useForm<OperatorLoginForm>({
    resolver: zodResolver(operatorLoginSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  const operatorLoginMutation = useMutation({
    mutationFn: async (data: OperatorLoginForm) => {
      return await apiRequest("/api/operator/login", "POST", { 
        username: data.username, 
        password: data.password 
      });
    },
    onSuccess: (data: any) => {
      login(data.user);
      toast({
        title: t('auth.loginSuccess'),
        description: `${t('auth.welcomeBack')}, ${data.user.username}!`,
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

  const onOperatorSubmit = (data: OperatorLoginForm) => {
    operatorLoginMutation.mutate(data);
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
                {t('auth.operatorLogin')}
              </h1>
              <p className="font-normal text-sm sm:text-base text-gray-600 [font-family:'Inter',sans-serif] tracking-[0]">
                {t('operator.orderManagement')}
              </p>
            </div>

            {/* Operator Form */}
            <form onSubmit={operatorForm.handleSubmit(onOperatorSubmit)} className="w-full space-y-4 sm:space-y-6">
              <div className="space-y-2">
                <Label htmlFor="username" className="text-sm sm:text-base font-medium text-gray-900 [font-family:'Inter',sans-serif]">
                  {t('auth.username')}
                </Label>
                <Input
                  data-testid="input-username"
                  id="username"
                  type="text"
                  placeholder={t('auth.username')}
                  className="w-full h-11 sm:h-12 text-sm sm:text-base [font-family:'Inter',sans-serif]"
                  {...operatorForm.register("username")}
                />
                {operatorForm.formState.errors.username && (
                  <p className="text-sm text-red-600">{t(operatorForm.formState.errors.username.message || '')}</p>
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
                  {...operatorForm.register("password")}
                />
                {operatorForm.formState.errors.password && (
                  <p className="text-sm text-red-600">{t(operatorForm.formState.errors.password.message || '')}</p>
                )}
              </div>

              <Button
                data-testid="button-submit"
                type="submit"
                className="w-full h-11 sm:h-12 bg-red-600 hover:bg-red-700 text-white text-sm sm:text-base font-medium [font-family:'Inter',sans-serif]"
                disabled={operatorLoginMutation.isPending}
              >
                {operatorLoginMutation.isPending ? `${t('common.loading')}` : t('auth.loginButton')}
              </Button>
            </form>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
