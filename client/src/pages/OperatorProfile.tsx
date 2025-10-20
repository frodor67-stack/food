import { useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { useLocation } from "wouter";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LogOut, User, ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Label } from "@/components/ui/label";

const profileSchema = z.object({
  pickupLocationId: z.coerce.number().min(0, "Выберите точку выдачи"),
});

type ProfileFormData = z.infer<typeof profileSchema>;

export default function OperatorProfile() {
  const { user, logout, login } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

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

  const form = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      pickupLocationId: user.pickupLocationId ?? 0,
    },
  });

  // Обновляем форму при загрузке пользователя и организации
  useEffect(() => {
    if (user.pickupLocationId !== null && user.pickupLocationId !== undefined) {
      form.setValue("pickupLocationId", user.pickupLocationId);
    }
  }, [user, form]);

  // Дополнительный эффект для обновления формы когда организация загружена
  useEffect(() => {
    if (organization && user.pickupLocationId !== null && user.pickupLocationId !== undefined) {
      form.reset({
        pickupLocationId: user.pickupLocationId
      });
    }
  }, [organization, user.pickupLocationId, form]);

  const updateMutation = useMutation({
    mutationFn: async (data: ProfileFormData) => {
      return await apiRequest("/api/operator/profile", "PUT", {
        pickupLocationId: data.pickupLocationId,
      });
    },
    onSuccess: (response: any) => {
      // Обновляем пользователя в контексте
      if (response.user) {
        login(response.user);
      }
      
      toast({
        title: "Профиль обновлен",
        description: "Точка выдачи успешно изменена",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка обновления",
        description: error.message || "Не удалось обновить профиль",
        variant: "destructive",
      });
    },
  });

  const handleLogout = () => {
    logout();
    setLocation("/operator/login");
  };

  const handleSubmit = (data: ProfileFormData) => {
    updateMutation.mutate(data);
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
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5 text-red-600" />
              Настройки профиля
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
              {/* Информация о пользователе */}
              <div className="space-y-4 pb-4 border-b">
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
              </div>

              {/* Выбор точки выдачи */}
              <div className="space-y-2">
                <Label htmlFor="pickupLocationId">
                  Точка выдачи <span className="text-red-600">*</span>
                </Label>
                
                {/* Debug info - ALWAYS VISIBLE */}
                <div className="text-xs text-gray-700 bg-yellow-100 border border-yellow-300 p-3 rounded">
                  <div>🔍 Debug Info:</div>
                  <div>isLoadingOrg: {String(isLoadingOrg)}</div>
                  <div>user.organizationId: {user.organizationId || 'не указан'}</div>
                  <div>organization: {organization ? 'загружена' : 'не загружена'}</div>
                  {organization && (
                    <>
                      <div>organization.id: {organization.id}</div>
                      <div>organization.name: {organization.name}</div>
                      <div>organization.locations тип: {Array.isArray(organization.locations) ? 'массив' : typeof organization.locations}</div>
                      <div>Количество точек: {organization.locations?.length || 0}</div>
                      {organization.locations && organization.locations.length > 0 && (
                        <div className="mt-1 text-green-700 font-semibold">
                          Точки: {JSON.stringify(organization.locations)}
                        </div>
                      )}
                    </>
                  )}
                </div>
                
                <Controller
                  name="pickupLocationId"
                  control={form.control}
                  render={({ field }) => {
                    const locations = organization?.locations || [];
                    console.log("=== Controller Render Debug ===");
                    console.log("field.value:", field.value);
                    console.log("organization:", organization);
                    console.log("locations:", locations);
                    console.log("locations.length:", locations.length);
                    console.log("isLoadingOrg:", isLoadingOrg);
                    
                    const selectValue = field.value !== null && field.value !== undefined ? field.value.toString() : "";
                    console.log("selectValue:", selectValue);
                    
                    return (
                      <Select
                        value={selectValue}
                        onValueChange={(value) => {
                          console.log("onValueChange called with:", value);
                          field.onChange(parseInt(value));
                        }}
                        disabled={isLoadingOrg}
                      >
                        <SelectTrigger 
                          id="pickupLocationId" 
                          data-testid="select-pickup-location"
                          className={form.formState.errors.pickupLocationId ? "border-red-500" : ""}
                        >
                          <SelectValue placeholder={isLoadingOrg ? "Загрузка..." : "Выберите точку выдачи"} />
                        </SelectTrigger>
                        <SelectContent>
                          {locations.length === 0 && !isLoadingOrg ? (
                            <div className="px-2 py-1.5 text-sm text-gray-500">
                              Нет доступных точек выдачи
                            </div>
                          ) : (
                            locations.map((location: string, idx: number) => {
                              console.log(`Rendering SelectItem ${idx}: ${location}`);
                              return (
                                <SelectItem key={idx} value={idx.toString()}>
                                  {location}
                                </SelectItem>
                              );
                            })
                          )}
                        </SelectContent>
                      </Select>
                    );
                  }}
                />
                {form.formState.errors.pickupLocationId && (
                  <p className="text-sm text-red-600">
                    {form.formState.errors.pickupLocationId.message}
                  </p>
                )}
                <p className="text-sm text-gray-500">
                  Выберите точку выдачи, где вы будете работать
                </p>
              </div>

              {/* Кнопка сохранения */}
              <div className="flex justify-end pt-4">
                <Button
                  type="submit"
                  disabled={updateMutation.isPending}
                  className="bg-red-600 hover:bg-red-700 text-white"
                  data-testid="button-save-profile"
                >
                  {updateMutation.isPending ? "Сохранение..." : "Сохранить изменения"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
