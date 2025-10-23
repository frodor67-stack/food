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
import { User, ArrowLeft, Lock, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Label } from "@/components/ui/label";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { OperatorHeader } from "@/components/OperatorHeader";
import { useLanguage } from '@/context/LanguageContext';

export default function OperatorProfile() {
  const { user, login } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { t } = useLanguage();
  const [selectedMealTypes, setSelectedMealTypes] = useState<string[]>(
    user?.allowedMealTypes || []
  );

  const changePasswordSchema = z.object({
    currentPassword: z.string().min(1, t('profile.enterCurrentPassword')),
    newPassword: z.string()
      .min(6, t('profile.passwordMinLength'))
      .refine((val) => val !== "123456", {
        message: t('profile.insecurePassword'),
      }),
    confirmPassword: z.string().min(1, t('profile.confirmNewPassword')),
  }).refine((data) => data.newPassword === data.confirmPassword, {
    message: t('profile.passwordsMismatch'),
    path: ["confirmPassword"],
  });

  type ChangePasswordForm = z.infer<typeof changePasswordSchema>;

  const mealTypes = [
    { id: 'breakfast', label: t('order.breakfast') },
    { id: 'lunch', label: t('order.lunch') },
    { id: 'dinner', label: t('order.dinner') },
    { id: 'night', label: t('order.nightShift') },
  ];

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
        title: t('common.success'),
        description: t('profile.passwordChanged'),
      });
      form.reset();
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: t('common.error'),
        description: error.message || t('profile.passwordChangeFailed'),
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
        title: t('operator.periodsUpdated'),
        description: t('operator.periodsChangedSuccessfully'),
      });
      
      queryClient.invalidateQueries({ queryKey: ['/api/operator/orders'] });
    },
    onError: (error: any) => {
      toast({
        title: t('operator.updateError'),
        description: error.message || t('operator.failedToUpdatePeriods'),
        variant: "destructive",
      });
    },
  });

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
        title: t('operator.selectPeriods'),
        description: t('operator.selectAtLeastOnePeriod'),
        variant: "destructive",
      });
      return;
    }
    
    updateMealTypesMutation.mutate(selectedMealTypes);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <OperatorHeader
        title={t('operator.operatorProfile')}
        subtitle={user.fullName || user.username}
        actions={
          <Button
            onClick={() => setLocation("/operator/orders")}
            variant="outline"
            className="text-gray-700 border-gray-300"
            data-testid="button-back"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            {t('common.back')}
          </Button>
        }
      />

      {/* Main Content */}
      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* User Info Card */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5 text-red-600" />
              {t('operator.profileInfo')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <Label className="text-sm font-medium text-gray-700">{t('operator.username')}</Label>
                <p className="mt-1 text-base text-gray-900">{user.username}</p>
              </div>
              {user.fullName && (
                <div>
                  <Label className="text-sm font-medium text-gray-700">{t('operator.fullName')}</Label>
                  <p className="mt-1 text-base text-gray-900">{user.fullName}</p>
                </div>
              )}
              {organization && (
                <div>
                  <Label className="text-sm font-medium text-gray-700">{t('operator.organization')}</Label>
                  <p className="mt-1 text-base text-gray-900">{organization.name}</p>
                </div>
              )}
              {pickupLocation && (
                <div>
                  <Label className="text-sm font-medium text-gray-700">{t('operator.pickupLocation')}</Label>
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
              {t('operator.allowedPeriods')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <p className="text-sm text-gray-600">
                {t('operator.selectPeriodsYouCanWork')}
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
                {updateMealTypesMutation.isPending ? t('operator.saving') : t('operator.savePeriods')}
              </Button>
              {selectedMealTypes.length === 0 && (
                <p className="text-sm text-red-600">
                  {t('operator.selectAtLeastOnePeriod')}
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
              {t('profile.changePassword')}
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
                      <FormLabel>{t('profile.currentPassword')}</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="password"
                          placeholder={t('profile.enterCurrentPasswordPlaceholder')}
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
                      <FormLabel>{t('profile.newPassword')}</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="password"
                          placeholder={t('profile.min6Characters')}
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
                      <FormLabel>{t('profile.confirmPassword')}</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="password"
                          placeholder={t('profile.repeatNewPassword')}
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
                  {changePasswordMutation.isPending ? t('profile.changing') : t('profile.changePassword')}
                </Button>
              </form>
            </Form>

            <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <p className="text-sm text-yellow-800">
                <strong>{t('profile.importantPasswordChange')}</strong> {t('profile.reloginRequired')}
              </p>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
