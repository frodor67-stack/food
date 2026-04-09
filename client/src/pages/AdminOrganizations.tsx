import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Building2, Upload, Trash2, Plus, Edit, MapPin } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useLocation } from "wouter";
import { useAuth } from "@/context/AuthContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Checkbox } from "@/components/ui/checkbox";
import type { Organization, PickupLocation, Location } from "@shared/schema";
import { useLanguage } from "@/context/LanguageContext";
import { AdminLayout } from "@/components/AdminLayout";

const createOrganizationSchema = z.object({
  name: z.string().min(1, "Введите наименование организации"),
});

const editOrganizationSchema = z.object({
  name: z.string().min(1, "Введите наименование организации"),
});

const createLocationSchema = z.object({
  name: z.string().min(1, "Введите название места выдачи"),
  locationId: z.number().optional(),
  isVisibleToUsers: z.boolean().default(true),
});

const editLocationSchema = z.object({
  name: z.string().min(1, "Введите название места выдачи"),
  locationId: z.number().optional(),
  isVisibleToUsers: z.boolean().default(true),
});

const createLocationRefSchema = z.object({
  name: z.string().min(1, "Введите название местоположения"),
  address: z.string().optional(),
});

type CreateOrganizationForm = z.infer<typeof createOrganizationSchema>;
type EditOrganizationForm = z.infer<typeof editOrganizationSchema>;
type CreateLocationForm = z.infer<typeof createLocationSchema>;
type EditLocationForm = z.infer<typeof editLocationSchema>;
type CreateLocationRefForm = z.infer<typeof createLocationRefSchema>;

export const AdminOrganizations = (): JSX.Element => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [location] = useLocation();
  const { t } = useLanguage();
  const [editingOrg, setEditingOrg] = React.useState<Organization | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);
  const [isLocationsDialogOpen, setIsLocationsDialogOpen] = React.useState(false);
  const [isLocationRefsDialogOpen, setIsLocationRefsDialogOpen] = React.useState(false);
  const [editingPickupLocation, setEditingPickupLocation] = React.useState<PickupLocation | null>(null);

  const { data: organizations = [], isLoading } = useQuery({
    queryKey: ['/api/organizations'],
    enabled: user?.role === 'admin',
  });

  // Загружаем все места выдачи (глобальные)
  const { data: pickupLocations = [] } = useQuery<PickupLocation[]>({
    queryKey: ['/api/pickup-locations'],
  });

  // Загружаем все местоположения (справочник)
  const { data: locationRefs = [] } = useQuery<Location[]>({
    queryKey: ['/api/locations'],
  });

  const form = useForm<CreateOrganizationForm>({
    resolver: zodResolver(createOrganizationSchema),
    defaultValues: {
      name: "",
    },
  });

  const editForm = useForm<EditOrganizationForm>({
    resolver: zodResolver(editOrganizationSchema),
    defaultValues: {
      name: "",
    },
  });

  const locationForm = useForm<CreateLocationForm>({
    resolver: zodResolver(createLocationSchema),
    defaultValues: {
      name: "",
      locationId: undefined,
      isVisibleToUsers: true,
    },
  });

  const locationRefForm = useForm<CreateLocationRefForm>({
    resolver: zodResolver(createLocationRefSchema),
    defaultValues: {
      name: "",
      address: "",
    },
  });

  const editLocationForm = useForm<EditLocationForm>({
    resolver: zodResolver(editLocationSchema),
    defaultValues: {
      name: "",
      locationId: undefined,
      isVisibleToUsers: true,
    },
  });

  const createOrganizationMutation = useMutation({
    mutationFn: async (data: CreateOrganizationForm) => {
      const code = data.name.replace(/[^a-zA-Zа-яА-Я0-9]/g, '').toUpperCase().slice(0, 6);
      return await apiRequest("/api/organizations", "POST", {
        name: data.name,
        code,
      });
    },
    onSuccess: () => {
      toast({
        title: "Организация создана",
        description: "Новая организация успешно добавлена в систему.",
      });
      form.reset();
      queryClient.invalidateQueries({ queryKey: ['/api/organizations'] });
      queryClient.invalidateQueries({ queryKey: ['/api/pickup-locations'] });
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка создания",
        description: error.message || "Не удалось создать организацию",
        variant: "destructive",
      });
    },
  });

  const updateOrganizationMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number, data: EditOrganizationForm }) => {
      return await apiRequest(`/api/organizations/${id}`, "PUT", {
        name: data.name,
        code: editingOrg?.code || data.name.replace(/[^a-zA-Zа-яА-Я0-9]/g, '').toUpperCase().slice(0, 6),
      });
    },
    onSuccess: () => {
      toast({
        title: "Организация обновлена",
        description: "Данные организации успешно обновлены",
      });
      editForm.reset();
      setEditingOrg(null);
      setIsEditDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ['/api/organizations'] });
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка обновления",
        description: error.message || "Не удалось обновить организацию",
        variant: "destructive",
      });
    },
  });

  const deleteOrganizationMutation = useMutation({
    mutationFn: async (organizationId: number) => {
      return await apiRequest(`/api/organizations/${organizationId}`, "DELETE");
    },
    onSuccess: () => {
      toast({
        title: "Организация удалена",
        description: "Организация успешно удалена из системы",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/organizations'] });
      queryClient.invalidateQueries({ queryKey: ['/api/pickup-locations'] });
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка удаления",
        description: error.message || "Не удалось удалить организацию",
        variant: "destructive",
      });
    },
  });

  const createLocationMutation = useMutation({
    mutationFn: async (data: CreateLocationForm) => {
      return await apiRequest("/api/pickup-locations", "POST", {
        name: data.name,
        locationId: data.locationId || null,
        isVisibleToUsers: data.isVisibleToUsers,
      });
    },
    onSuccess: () => {
      toast({
        title: "Место выдачи создано",
        description: "Новое место выдачи успешно добавлено",
      });
      locationForm.reset();
      queryClient.invalidateQueries({ queryKey: ['/api/pickup-locations'] });
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка создания",
        description: error.message || "Не удалось создать место выдачи",
        variant: "destructive",
      });
    },
  });

  const deleteLocationMutation = useMutation({
    mutationFn: async (locationId: number) => {
      return await apiRequest(`/api/pickup-locations/${locationId}`, "DELETE");
    },
    onSuccess: () => {
      toast({
        title: "Успешно",
        description: "Место выдачи удалено",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/pickup-locations'] });
    },
    onError: (error: any) => {
      console.error('Delete location error:', error);
      toast({
        title: "Не удалось удалить",
        description: error.message || "Не удалось удалить место выдачи",
        variant: "destructive",
      });
    },
  });

  const createLocationRefMutation = useMutation({
    mutationFn: async (data: CreateLocationRefForm) => {
      return await apiRequest("/api/locations", "POST", {
        name: data.name,
        address: data.address || null,
      });
    },
    onSuccess: () => {
      toast({
        title: "Местоположение создано",
        description: "Новое местоположение успешно добавлено в справочник",
      });
      locationRefForm.reset();
      queryClient.invalidateQueries({ queryKey: ['/api/locations'] });
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка создания",
        description: error.message || "Не удалось создать местоположение",
        variant: "destructive",
      });
    },
  });

  const deleteLocationRefMutation = useMutation({
    mutationFn: async (locationId: number) => {
      return await apiRequest(`/api/locations/${locationId}`, "DELETE");
    },
    onSuccess: () => {
      toast({
        title: "Успешно",
        description: "Местоположение удалено из справочника",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/locations'] });
    },
    onError: (error: any) => {
      toast({
        title: "Не удалось удалить",
        description: error.message || "Не удалось удалить местоположение",
        variant: "destructive",
      });
    },
  });

  const updatePickupLocationMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: EditLocationForm }) => {
      return await apiRequest(`/api/pickup-locations/${id}`, "PUT", {
        name: data.name,
        locationId: data.locationId || null,
        isVisibleToUsers: data.isVisibleToUsers,
      });
    },
    onSuccess: () => {
      toast({
        title: "Место выдачи обновлено",
        description: "Изменения успешно сохранены",
      });
      setEditingPickupLocation(null);
      editLocationForm.reset();
      queryClient.invalidateQueries({ queryKey: ['/api/pickup-locations'] });
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка обновления",
        description: error.message || "Не удалось обновить место выдачи",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: CreateOrganizationForm) => {
    createOrganizationMutation.mutate(data);
  };

  const onEditSubmit = (data: EditOrganizationForm) => {
    if (editingOrg) {
      updateOrganizationMutation.mutate({ id: editingOrg.id, data });
    }
  };

  const onLocationSubmit = (data: CreateLocationForm) => {
    createLocationMutation.mutate(data);
  };

  const onLocationRefSubmit = (data: CreateLocationRefForm) => {
    createLocationRefMutation.mutate(data);
  };

  const onEditLocationSubmit = (data: EditLocationForm) => {
    if (editingPickupLocation) {
      updatePickupLocationMutation.mutate({ id: editingPickupLocation.id, data });
    }
  };

  const handleEditOrganization = (org: Organization) => {
    setEditingOrg(org);
    editForm.reset({
      name: org.name,
    });
    setIsEditDialogOpen(true);
  };

  const handleEditPickupLocation = (pickupLocation: PickupLocation) => {
    setEditingPickupLocation(pickupLocation);
    editLocationForm.reset({
      name: pickupLocation.name,
      locationId: pickupLocation.locationId || undefined,
      isVisibleToUsers: pickupLocation.isVisibleToUsers,
    });
  };

  const handleManageLocations = () => {
    setIsLocationsDialogOpen(true);
  };

  const handleManageLocationRefs = () => {
    setIsLocationRefsDialogOpen(true);
  };

  const handleDeleteOrganization = (organizationId: number) => {
    if (window.confirm("Вы уверены, что хотите удалить эту организацию?")) {
      deleteOrganizationMutation.mutate(organizationId);
    }
  };

  const handleDeleteLocation = (locationId: number) => {
    if (window.confirm("Вы уверены, что хотите удалить это место выдачи?")) {
      deleteLocationMutation.mutate(locationId);
    }
  };

  const handleDeleteLocationRef = (locationId: number) => {
    if (window.confirm("Вы уверены, что хотите удалить это местоположение из справочника?")) {
      deleteLocationRefMutation.mutate(locationId);
    }
  };

  return (
    <AdminLayout requiredPermission="organizations">
      <div className="flex flex-col">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">
            Организации
          </h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Create Organization Form */}
          <Card className="border border-gray-200">
            <CardContent className="p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-6">Создать организацию</h2>

              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-sm font-medium text-gray-700">
                    Наименование организации
                  </Label>
                  <Input
                    id="name"
                    placeholder="Введите наименование организации"
                    className="w-full"
                    {...form.register("name")}
                    data-testid="input-org-name"
                  />
                  {form.formState.errors.name && (
                    <p className="text-sm text-red-600">{form.formState.errors.name.message}</p>
                  )}
                </div>

                <p className="text-sm text-gray-500">
                  После создания организации вы сможете назначить пользователям место выдачи из глобального списка мест выдачи.
                </p>

                <Button
                  type="submit"
                  className="w-full bg-red-600 hover:bg-red-700 text-white"
                  disabled={createOrganizationMutation.isPending}
                  data-testid="button-create-org"
                >
                  <Building2 className="w-4 h-4 mr-2" />
                  {createOrganizationMutation.isPending ? "Создание..." : "Создать организацию"}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Upload from File */}
          <Card className="border border-gray-200">
            <CardContent className="p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-6">Загрузка из файла JSON</h2>

              <div className="text-center py-12 border-2 border-dashed border-gray-300 rounded-lg">
                <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-sm text-gray-600 mb-4">
                  Перетащите JSON файл сюда или нажмите для выбора
                </p>
                <Button variant="outline">
                  Выбрать файл
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Organizations List */}
        <Card className="border border-gray-200">
          <CardContent className="p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4 sm:mb-6">
              <h2 className="text-base sm:text-lg font-semibold text-gray-900">Список организаций</h2>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="text-purple-600 border-purple-600 hover:bg-purple-50"
                  onClick={handleManageLocationRefs}
                  data-testid="button-manage-location-refs"
                >
                  <MapPin className="w-4 h-4 mr-2" />
                  Местоположения
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-blue-600 border-blue-600 hover:bg-blue-50"
                  onClick={handleManageLocations}
                  data-testid="button-manage-global-locations"
                >
                  <MapPin className="w-4 h-4 mr-2" />
                  Места выдачи
                </Button>
              </div>
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">ID</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Наименование</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Код</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Дата создания</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Действия</th>
                  </tr>
                </thead>
                <tbody>
                  {(organizations as Organization[]).map((org) => (
                    <tr key={org.id} className="border-b border-gray-100" data-testid={`row-org-${org.id}`}>
                      <td className="py-4 px-4 text-sm text-gray-900">{org.id.toString().padStart(3, '0')}</td>
                      <td className="py-4 px-4 text-sm font-medium text-gray-900">{org.name}</td>
                      <td className="py-4 px-4 text-sm text-gray-600">{org.code}</td>
                      <td className="py-4 px-4 text-sm text-gray-600">
                        {org.createdAt ? new Date(org.createdAt).toLocaleDateString('ru-RU') : '-'}
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-600 hover:text-red-700"
                            onClick={() => handleEditOrganization(org)}
                            data-testid={`button-edit-org-${org.id}`}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-600 hover:text-red-700"
                            onClick={() => handleDeleteOrganization(org.id)}
                            data-testid={`button-delete-org-${org.id}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden space-y-4">
              {(organizations as Organization[]).map((org) => (
                <div key={org.id} className="bg-white border border-gray-200 rounded-lg p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="text-base font-semibold text-gray-900">{org.name}</h3>
                      <p className="text-sm text-gray-500">ID: {org.id.toString().padStart(3, '0')}</p>
                      <p className="text-sm text-gray-500">Код: {org.code}</p>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 text-red-600"
                      onClick={() => handleEditOrganization(org)}
                    >
                      <Edit className="w-4 h-4 mr-1" />
                      Изменить
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 text-red-600"
                      onClick={() => handleDeleteOrganization(org.id)}
                    >
                      <Trash2 className="w-4 h-4 mr-1" />
                      Удалить
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Edit Organization Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Редактировать организацию</DialogTitle>
            </DialogHeader>
            <form onSubmit={editForm.handleSubmit(onEditSubmit)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Наименование организации</Label>
                <Input
                  id="edit-name"
                  placeholder="Введите наименование организации"
                  {...editForm.register("name")}
                />
                {editForm.formState.errors.name && (
                  <p className="text-sm text-red-600">{editForm.formState.errors.name.message}</p>
                )}
              </div>

              <div className="flex space-x-2 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => setIsEditDialogOpen(false)}
                >
                  Отмена
                </Button>
                <Button
                  type="submit"
                  className="flex-1 bg-red-600 hover:bg-red-700"
                  disabled={updateOrganizationMutation.isPending}
                >
                  {updateOrganizationMutation.isPending ? "Сохранение..." : "Сохранить"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Manage Locations Dialog */}
        <Dialog open={isLocationsDialogOpen} onOpenChange={setIsLocationsDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
            <DialogHeader>
              <DialogTitle>{t('admin.manageLocations')}</DialogTitle>
            </DialogHeader>

            <div className="flex-1 overflow-y-auto min-h-0 -mx-6 px-6">
              <div className="space-y-6 pr-4">
                {/* Edit Location Form */}
                {editingPickupLocation ? (
                  <div className="border-b pb-4 bg-blue-50 p-4 rounded-lg">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-semibold">Редактировать место выдачи</h3>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setEditingPickupLocation(null);
                          editLocationForm.reset();
                        }}
                        data-testid="button-cancel-edit-location"
                      >
                        Отмена
                      </Button>
                    </div>
                    <form onSubmit={editLocationForm.handleSubmit(onEditLocationSubmit)} className="space-y-3">
                      <div className="flex space-x-2">
                        <Input
                          placeholder="Название места выдачи"
                          {...editLocationForm.register("name")}
                          className="flex-1"
                          data-testid="input-edit-location-name"
                        />
                        <Button
                          type="submit"
                          className="bg-blue-600 hover:bg-blue-700"
                          disabled={updatePickupLocationMutation.isPending}
                          data-testid="button-update-location"
                        >
                          {updatePickupLocationMutation.isPending ? "Сохранение..." : "Сохранить"}
                        </Button>
                      </div>
                      <div className="flex items-center space-x-2">
                        <MapPin className="w-4 h-4 text-gray-400" />
                        <select
                          {...editLocationForm.register("locationId", {
                            setValueAs: (v) => v === "" ? undefined : Number(v)
                          })}
                          className="flex-1 h-10 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
                          data-testid="select-edit-location"
                        >
                          <option value="">Без местоположения</option>
                          {locationRefs.map((loc) => (
                            <option key={loc.id} value={loc.id}>
                              {loc.name} {loc.address && `(${loc.address})`}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex items-center space-x-2 pt-2">
                        <Checkbox
                          id="edit-is-visible"
                          checked={editLocationForm.watch("isVisibleToUsers")}
                          onCheckedChange={(checked) => editLocationForm.setValue("isVisibleToUsers", checked as boolean)}
                        />
                        <Label htmlFor="edit-is-visible" className="text-sm font-medium">
                          Доступно для выбора сотрудниками
                        </Label>
                      </div>
                      {editLocationForm.formState.errors.name && (
                        <p className="text-sm text-red-600">{editLocationForm.formState.errors.name.message}</p>
                      )}
                    </form>
                  </div>
                ) : (
                  /* Add Location Form */
                  <div className="border-b pb-4">
                    <h3 className="text-sm font-semibold mb-3">Добавить новое место выдачи</h3>
                    <form onSubmit={locationForm.handleSubmit(onLocationSubmit)} className="space-y-3">
                      <div className="flex space-x-2">
                        <Input
                          placeholder="Название места выдачи"
                          {...locationForm.register("name")}
                          className="flex-1"
                          data-testid="input-location-name"
                        />
                        <Button
                          type="submit"
                          className="bg-red-600 hover:bg-red-700"
                          disabled={createLocationMutation.isPending}
                          data-testid="button-add-location"
                        >
                          <Plus className="w-4 h-4 mr-1" />
                          {createLocationMutation.isPending ? "Добавление..." : "Добавить"}
                        </Button>
                      </div>
                      <div className="flex items-center space-x-2">
                        <MapPin className="w-4 h-4 text-gray-400" />
                        <select
                          {...locationForm.register("locationId", {
                            setValueAs: (v) => v === "" ? undefined : Number(v)
                          })}
                          className="flex-1 h-10 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
                          data-testid="select-location"
                        >
                          <option value="">Без местоположения</option>
                          {locationRefs.map((loc) => (
                            <option key={loc.id} value={loc.id}>
                              {loc.name} {loc.address && `(${loc.address})`}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex items-center space-x-2 pt-2">
                        <Checkbox
                          id="create-is-visible"
                          checked={locationForm.watch("isVisibleToUsers")}
                          onCheckedChange={(checked) => locationForm.setValue("isVisibleToUsers", checked as boolean)}
                        />
                        <Label htmlFor="create-is-visible" className="text-sm font-medium">
                          Доступно для выбора сотрудниками
                        </Label>
                      </div>
                      {locationForm.formState.errors.name && (
                        <p className="text-sm text-red-600">{locationForm.formState.errors.name.message}</p>
                      )}
                    </form>
                  </div>
                )}

                {/* Locations List */}
                <div>
                  <h3 className="text-sm font-semibold mb-3">Список мест выдачи</h3>
                  {pickupLocations.length === 0 ? (
                    <p className="text-sm text-gray-500 text-center py-4">Нет мест выдачи</p>
                  ) : (
                    <div className="space-y-2">
                      {pickupLocations.map((location) => (
                        <div
                          key={location.id}
                          className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                          data-testid={`location-item-${location.id}`}
                        >
                          <div className="flex items-center space-x-3 flex-1">
                            <MapPin className="w-4 h-4 text-gray-500" />
                            <div className="flex-1">
                              <div className="flex items-center space-x-2">
                                <span className="text-sm font-medium">{location.name}</span>
                                {!location.active && (
                                  <span className="text-xs bg-gray-200 text-gray-600 px-2 py-0.5 rounded">Неактивно</span>
                                )}
                                {location.isVisibleToUsers === false && (
                                  <span className="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded">Скрыто</span>
                                )}
                              </div>
                              {location.locationId && (() => {
                                const locationRef = locationRefs.find(loc => loc.id === location.locationId);
                                return locationRef ? (
                                  <p className="text-xs text-gray-500 mt-0.5">
                                    Местоположение: {locationRef.name}
                                    {locationRef.address && ` (${locationRef.address})`}
                                  </p>
                                ) : null;
                              })()}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-blue-600 hover:text-blue-700"
                              onClick={() => handleEditPickupLocation(location)}
                              data-testid={`button-edit-location-${location.id}`}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-red-600 hover:text-red-700"
                              onClick={() => handleDeleteLocation(location.id)}
                              data-testid={`button-delete-location-${location.id}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Manage Location Refs Dialog */}
        <Dialog open={isLocationRefsDialogOpen} onOpenChange={setIsLocationRefsDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
            <DialogHeader>
              <DialogTitle>{t('admin.manageLocationsDictionary')}</DialogTitle>
            </DialogHeader>

            <div className="flex-1 overflow-y-auto min-h-0 -mx-6 px-6">
              <div className="space-y-6 pr-4">
                {/* Add Location Ref Form */}
                <div className="border-b pb-4">
                  <h3 className="text-sm font-semibold mb-3">Добавить новое местоположение</h3>
                  <form onSubmit={locationRefForm.handleSubmit(onLocationRefSubmit)} className="space-y-3">
                    <div className="flex space-x-2">
                      <Input
                        placeholder="Название местоположения"
                        {...locationRefForm.register("name")}
                        className="flex-1"
                        data-testid="input-location-ref-name"
                      />
                      <Button
                        type="submit"
                        className="bg-purple-600 hover:bg-purple-700"
                        disabled={createLocationRefMutation.isPending}
                        data-testid="button-add-location-ref"
                      >
                        <Plus className="w-4 h-4 mr-1" />
                        {createLocationRefMutation.isPending ? "Добавление..." : "Добавить"}
                      </Button>
                    </div>
                    <Input
                      placeholder="Адрес (необязательно)"
                      {...locationRefForm.register("address")}
                      className="w-full"
                      data-testid="input-location-ref-address"
                    />
                    {locationRefForm.formState.errors.name && (
                      <p className="text-sm text-red-600">{locationRefForm.formState.errors.name.message}</p>
                    )}
                  </form>
                </div>

                {/* Location Refs List */}
                <div>
                  <h3 className="text-sm font-semibold mb-3">Список местоположений</h3>
                  {locationRefs.length === 0 ? (
                    <p className="text-sm text-gray-500 text-center py-4">Нет местоположений в справочнике</p>
                  ) : (
                    <div className="space-y-2">
                      {locationRefs.map((locationRef) => (
                        <div
                          key={locationRef.id}
                          className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                          data-testid={`location-ref-item-${locationRef.id}`}
                        >
                          <div className="flex items-center space-x-3 flex-1">
                            <MapPin className="w-4 h-4 text-purple-500" />
                            <div className="flex-1">
                              <div className="flex items-center space-x-2">
                                <span className="text-sm font-medium">{locationRef.name}</span>
                                {!locationRef.active && (
                                  <span className="text-xs bg-gray-200 text-gray-600 px-2 py-0.5 rounded">Неактивно</span>
                                )}
                              </div>
                              {locationRef.address && (
                                <p className="text-xs text-gray-500 mt-0.5">{locationRef.address}</p>
                              )}
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-600 hover:text-red-700"
                            onClick={() => handleDeleteLocationRef(locationRef.id)}
                            data-testid={`button-delete-location-ref-${locationRef.id}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};
