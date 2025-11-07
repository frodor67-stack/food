import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ShoppingCart, Users, Building2, FileText, Upload, Trash2, Plus, LogOut, Edit, MapPin, Lock } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/context/AuthContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Organization, PickupLocation, Location } from "@shared/schema";
import { useLanguage } from "@/context/LanguageContext";

const createOrganizationSchema = z.object({
  name: z.string().min(1, "Введите наименование организации"),
});

const editOrganizationSchema = z.object({
  name: z.string().min(1, "Введите наименование организации"),
});

const createLocationSchema = z.object({
  name: z.string().min(1, "Введите название места выдачи"),
  locationId: z.number().optional(),
});

const editLocationSchema = z.object({
  name: z.string().min(1, "Введите название места выдачи"),
  locationId: z.number().optional(),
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
  const { user, logout } = useAuth();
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

  const currentPage = location.includes('/admin/users') ? 'users' :
                     location.includes('/admin/organizations') ? 'organizations' :
                     location.includes('/admin/reports') ? 'reports' : 'orders';

  const menuItems = [
    { id: 'orders', label: t('admin.orders'), icon: ShoppingCart, href: '/admin/orders' },
    { id: 'users', label: t('admin.users'), icon: Users, href: '/admin/users' },
    { id: 'organizations', label: t('admin.organizations'), icon: Building2, href: '/admin/organizations' },
    { id: 'reports', label: t('admin.reports'), icon: FileText, href: '/admin/reports' },
  ];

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
    <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row">
      {/* Sidebar - Desktop */}
      <div className="hidden md:flex md:w-64 bg-white border-r border-gray-200 flex-col">
        <div className="p-4 lg:p-6">
          <h1 className="text-base lg:text-lg font-semibold text-gray-900">{t('admin.management')}</h1>
        </div>
        
        <nav className="flex-1 px-3 lg:px-4 space-y-1 lg:space-y-2">
          {menuItems.map((item) => {
            const isActive = currentPage === item.id;
            const Icon = item.icon;
            
            return (
              <Link
                key={item.id}
                href={item.href}
                className={`flex items-center space-x-2 lg:space-x-3 px-2 lg:px-3 py-2 rounded-lg text-xs lg:text-sm font-medium transition-colors ${
                  isActive 
                    ? 'bg-red-600 text-white' 
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                <Icon className="w-4 h-4 lg:w-5 lg:h-5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Mobile Navigation */}
      <div className="md:hidden bg-white border-b border-gray-200">
        <div className="flex items-center justify-between p-4">
          <h1 className="text-lg font-semibold text-gray-900">{t('admin.management')}</h1>
          <Button variant="ghost" size="sm" onClick={logout} className="text-sm">
            <LogOut className="w-4 h-4 mr-1" />
            {t('common.logout')}
          </Button>
        </div>
        <nav className="flex overflow-x-auto pb-2 px-4 space-x-2">
          {menuItems.map((item) => {
            const isActive = currentPage === item.id;
            const Icon = item.icon;
            
            return (
              <Link
                key={item.id}
                href={item.href}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  isActive 
                    ? 'bg-red-600 text-white' 
                    : 'text-gray-600 bg-gray-100'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {/* Header with user actions */}
          <div className="flex justify-end items-center mb-6 gap-2">
            <Link
              href="/admin/change-password"
              className="flex items-center space-x-2 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              data-testid="button-change-password"
            >
              <Lock className="w-4 h-4" />
              <span>Изменить пароль</span>
            </Link>
            <Button
              onClick={logout}
              variant="outline"
              size="sm"
              className="flex items-center space-x-2"
              data-testid="button-logout"
            >
              <LogOut className="w-4 h-4" />
              <span>{t('common.logout')}</span>
            </Button>
          </div>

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
        </main>
      </div>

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
          
          <ScrollArea className="flex-1 -mx-6 px-6">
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
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Manage Location Refs Dialog */}
      <Dialog open={isLocationRefsDialogOpen} onOpenChange={setIsLocationRefsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>{t('admin.manageLocationsDictionary')}</DialogTitle>
          </DialogHeader>
          
          <ScrollArea className="flex-1 -mx-6 px-6">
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
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </div>
  );
};
