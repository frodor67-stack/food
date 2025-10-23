import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { LogOut, User, ArrowLeft, Lock, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Label } from "@/components/ui/label";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Введите текущий пароль"),
  newPassword: z.string()
    .min(6, "Пароль должен быть не менее 6 символов")
    .refine((val) => val !== "123456", {
      message: "Пароль не может быть \"123456\". Придумайте другой пароль",
    }),
  confirmPassword: z.string().min(1, "Подтвердите новый пароль"),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Пароли не совпадают",
  path: ["confirmPassword"],
});

type ChangePasswordForm = z.infer<typeof changePasswordSchema>;

const mealTypes = [
  { id: 'breakfast', label: 'Завтрак' },
  { id: 'lunch', label: 'Обед' },
  { id: 'dinner', label: 'Ужин' },
  { id: 'night', label: 'Ночной обед' },
];

export default function OperatorProfile() {
  const { user, logout, login } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedMealTypes, setSelectedMealTypes] = useState<string[]>(
    user?.allowedMealTypes || []
  );

  // Если пользователь не оператор, перенаправляем
  if (!user || user.role !== "operator") {
    setLocation("/operator/login");
    return null;
  }

  // Получаем организацию оператора
  const { data: organization, isLoading: isLoadingOrg } = useQuery({
    queryKey: ["/api/organizations", user.organizationId],
    enabled: !!user.organizationId,
    queryFn: async () => {
      const response = await fetch(`/api/organizations/${user.organizationId}`);
      if (!response.ok) throw new Error("Failed to fetch organization");
      return response.json();
    },
  });

  // Получаем место выдачи оператора
  const { data: pickupLocation } = useQuery({
    queryKey: ["/api/pickup-locations", user.pickupLocationId],
    enabled: !!user.pickupLocationId,
    queryFn: async () => {
      const response = await fetch(`/api/pickup-locations/${user.pickupLocationId}`);
      if (!response.ok) throw new Error("Failed to fetch pickup location");
      return response.json();
    },
  });

  const form = useForm<ChangePasswordForm>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: async (data: ChangePasswordForm) => {
      return await apiRequest("/api/operator/change-password", "POST", {
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      });
    },
    onSuccess: () => {
      toast({
        title: "Успешно",
        description: "Пароль успешно изменен",
      });
      form.reset();
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Ошибка",
        description: error.message || "Не удалось изменить пароль",
      });
    },
  });

  const updateMealTypesMutation = useMutation({
    mutationFn: async (allowedMealTypes: string[]) => {
      return await apiRequest("/api/operator/update-meal-types", "PUT", {
        allowedMealTypes,
      });
    },
    onSuccess: (response: any) => {
      // Обновляем пользователя в контексте
      if (response.user) {
        login(response.user);
      }
      
      toast({
        title: "Периоды обновлены",
        description: "Разрешенные периоды выдачи успешно изменены",
      });
      
      queryClient.invalidateQueries({ queryKey: ['/api/operator/orders'] });
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка обновления",
        description: error.message || "Не удалось обновить периоды выдачи",
        variant: "destructive",
      });
    },
  });

  const handleLogout = () => {
    logout();
    setLocation("/operator/login");
  };

  const handleSubmit = (data: ChangePasswordForm) => {
    changePasswordMutation.mutate(data);
  };

  const handleMealTypeToggle = (mealTypeId: string) => {
    const newSelection = selectedMealTypes.includes(mealTypeId)
      ? selectedMealTypes.filter(id => id !== mealTypeId)
      : [...selectedMealTypes, mealTypeId];
    
    setSelectedMealTypes(newSelection);
  };

  const handleSaveMealTypes = () => {
    if (selectedMealTypes.length === 0) {
      toast({
        title: "Выберите периоды",
        description: "Необходимо выбрать хотя бы один период выдачи",
        variant: "destructive",
      });
      return;
    }
    
    updateMealTypesMutation.mutate(selectedMealTypes);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Профиль оператора</h1>
              <p className="text-sm text-gray-600 mt-1">
                {user.fullName || user.username}
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                onClick={() => setLocation("/operator/orders")}
                variant="outline"
                className="text-gray-700 border-gray-300"
                data-testid="button-back"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Назад
              </Button>
              <Button
                onClick={handleLogout}
                variant="outline"
                className="text-gray-700 border-gray-300"
                data-testid="button-logout"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Выход
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* User Info Card */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5 text-red-600" />
              Информация о профиле
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <Label className="text-sm font-medium text-gray-700">Имя пользователя</Label>
                <p className="mt-1 text-base text-gray-900">{user.username}</p>
              </div>
              {user.fullName && (
                <div>
                  <Label className="text-sm font-medium text-gray-700">Полное имя</Label>
                  <p className="mt-1 text-base text-gray-900">{user.fullName}</p>
                </div>
              )}
              {organization && (
                <div>
                  <Label className="text-sm font-medium text-gray-700">Организация</Label>
                  <p className="mt-1 text-base text-gray-900">{organization.name}</p>
                </div>
              )}
              {pickupLocation && (
                <div>
                  <Label className="text-sm font-medium text-gray-700">Место выдачи</Label>
                  <p className="mt-1 text-base text-gray-900">{pickupLocation.name}</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Allowed Meal Types Card */}
        <Card className="mb-6 border border-gray-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-red-600" />
              Разрешенные периоды выдачи
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <p className="text-sm text-gray-600">
                Выберите периоды выдачи, на которых вы можете работать
              </p>
              <div className="space-y-3">
                {mealTypes.map((mealType) => (
                  <div key={mealType.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={mealType.id}
                      checked={selectedMealTypes.includes(mealType.id)}
                      onCheckedChange={() => handleMealTypeToggle(mealType.id)}
                      data-testid={`checkbox-meal-type-${mealType.id}`}
                    />
                    <label
                      htmlFor={mealType.id}
                      className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                    >
                      {mealType.label}
                    </label>
                  </div>
                ))}
              </div>
              <Button
                onClick={handleSaveMealTypes}
                disabled={updateMealTypesMutation.isPending || selectedMealTypes.length === 0}
                className="w-full bg-red-600 hover:bg-red-700 text-white"
                data-testid="button-save-meal-types"
              >
                {updateMealTypesMutation.isPending ? "Сохранение..." : "Сохранить периоды выдачи"}
              </Button>
              {selectedMealTypes.length === 0 && (
                <p className="text-sm text-red-600">
                  Необходимо выбрать хотя бы один период выдачи
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Change Password Card */}
        <Card className="border border-gray-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lock className="h-5 w-5 text-red-600" />
              Изменить пароль
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="currentPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Текущий пароль</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="password"
                          placeholder="Введите текущий пароль"
                          data-testid="input-current-password"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="newPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Новый пароль</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="password"
                          placeholder="Минимум 6 символов"
                          data-testid="input-new-password"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="confirmPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Подтвердите новый пароль</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="password"
                          placeholder="Повторите новый пароль"
                          data-testid="input-confirm-password"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button
                  type="submit"
                  className="w-full bg-red-600 hover:bg-red-700 text-white"
                  disabled={changePasswordMutation.isPending}
                  data-testid="button-change-password"
                >
                  {changePasswordMutation.isPending ? "Изменение..." : "Изменить пароль"}
                </Button>
              </form>
            </Form>

            <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <p className="text-sm text-yellow-800">
                <strong>⚠️ Важно:</strong> После изменения пароля вам нужно будет войти заново с новым паролем.
              </p>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
