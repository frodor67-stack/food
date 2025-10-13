import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ShoppingCart, Users, Building2, FileText, Truck, Upload, Trash2, Plus, LogOut, Edit, Lock } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/context/AuthContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Organization } from "@shared/schema";

const createOrganizationSchema = z.object({
  name: z.string().min(1, "Введите наименование организации"),
  locations: z.array(z.object({
    address: z.string().min(1, "Введите место выдачи")
  })).min(1, "Добавьте хотя бы одно место выдачи"),
});

type CreateOrganizationForm = z.infer<typeof createOrganizationSchema>;

export const AdminOrganizations = (): JSX.Element => {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [location] = useLocation();
  const [editingOrg, setEditingOrg] = React.useState<Organization | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);

  const { data: organizations = [], isLoading } = useQuery({
    queryKey: ['/api/organizations'],
    enabled: user?.role === 'admin',
  });

  const form = useForm<CreateOrganizationForm>({
    resolver: zodResolver(createOrganizationSchema),
    defaultValues: {
      name: "",
      locations: [{ address: "" }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "locations"
  });

  const editForm = useForm<CreateOrganizationForm>({
    resolver: zodResolver(createOrganizationSchema),
    defaultValues: {
      name: "",
      locations: [{ address: "" }],
    },
  });

  const { fields: editFields, append: editAppend, remove: editRemove } = useFieldArray({
    control: editForm.control,
    name: "locations"
  });

  const createOrganizationMutation = useMutation({
    mutationFn: async (data: CreateOrganizationForm) => {
      const code = data.name.replace(/[^a-zA-Zа-яА-Я0-9]/g, '').toUpperCase().slice(0, 6);
      return await apiRequest("/api/organizations", "POST", { 
        name: data.name,
        code,
        locations: data.locations.map(l => l.address)
      });
    },
    onSuccess: () => {
      toast({
        title: "Организация создана",
        description: "Новая организация успешно добавлена в систему",
      });
      form.reset();
      queryClient.invalidateQueries({ queryKey: ['/api/organizations'] });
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
    mutationFn: async ({ id, data }: { id: number, data: CreateOrganizationForm }) => {
      return await apiRequest(`/api/organizations/${id}`, "PUT", { 
        name: data.name,
        code: editingOrg?.code || data.name.replace(/[^a-zA-Zа-яА-Я0-9]/g, '').toUpperCase().slice(0, 6),
        locations: data.locations.map(l => l.address)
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
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка удаления",
        description: error.message || "Не удалось удалить организацию",
        variant: "destructive",
      });
    },
  });

  const currentPage = location.includes('/admin/users') ? 'users' :
                     location.includes('/admin/organizations') ? 'organizations' :
                     location.includes('/admin/reports') ? 'reports' :
                     location.includes('/admin/pickup') ? 'pickup' : 'orders';

  const menuItems = [
    { id: 'orders', label: 'Заказы', icon: ShoppingCart, href: '/admin/orders' },
    { id: 'users', label: 'Пользователи', icon: Users, href: '/admin/users' },
    { id: 'organizations', label: 'Организации', icon: Building2, href: '/admin/organizations' },
    { id: 'reports', label: 'Отчеты', icon: FileText, href: '/admin/reports' },
    { id: 'pickup', label: 'Выдача заказов', icon: Truck, href: '/admin/pickup' },
  ];

  const onSubmit = (data: CreateOrganizationForm) => {
    createOrganizationMutation.mutate(data);
  };

  const onEditSubmit = (data: CreateOrganizationForm) => {
    if (editingOrg) {
      updateOrganizationMutation.mutate({ id: editingOrg.id, data });
    }
  };

  const handleEditOrganization = (org: Organization) => {
    setEditingOrg(org);
    
    // Заполняем форму редактирования данными организации
    editForm.reset({
      name: org.name,
      locations: Array.isArray(org.locations) && org.locations.length > 0 
        ? org.locations.map(loc => ({ address: loc }))
        : [{ address: "" }]
    });
    
    setIsEditDialogOpen(true);
  };

  const handleDeleteOrganization = (organizationId: number) => {
    if (window.confirm("Вы уверены, что хотите удалить эту организацию?")) {
      deleteOrganizationMutation.mutate(organizationId);
    }
  };

  const addEditLocation = () => {
    editAppend({ address: "" });
  };

  const removeEditLocation = (index: number) => {
    if (editFields.length > 1) {
      editRemove(index);
    }
  };

  const addLocation = () => {
    append({ address: "" });
  };

  const removeLocation = (index: number) => {
    if (fields.length > 1) {
      remove(index);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row">
      {/* Sidebar - Desktop */}
      <div className="hidden md:flex md:w-64 bg-white border-r border-gray-200 flex-col">
        <div className="p-4 lg:p-6">
          <h1 className="text-base lg:text-lg font-semibold text-gray-900">Управление</h1>
        </div>
        
        <nav className="flex-1 px-3 lg:px-4 space-y-1 lg:space-y-2 pb-24">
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
          <h1 className="text-lg font-semibold text-gray-900">Управление</h1>
          <Button variant="ghost" size="sm" onClick={logout} className="text-sm">
            <LogOut className="w-4 h-4 mr-1" />
            Выйти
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
                    />
                    {form.formState.errors.name && (
                      <p className="text-sm text-red-600">{form.formState.errors.name.message}</p>
                    )}
                  </div>

                  <div className="space-y-4">
                    <Label className="text-sm font-medium text-gray-700">
                      Места выдачи
                    </Label>
                    {fields.map((field, index) => (
                      <div key={field.id} className="flex space-x-2">
                        <Input
                          placeholder="Введите место выдачи"
                          className="flex-1"
                          {...form.register(`locations.${index}.address`)}
                        />
                        {fields.length > 1 && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => removeLocation(index)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    ))}
                    {form.formState.errors.locations && (
                      <p className="text-sm text-red-600">{form.formState.errors.locations.message}</p>
                    )}
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={addLocation}
                    className="w-full"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Добавить место выдачи
                  </Button>

                  <Button
                    type="submit"
                    className="w-full bg-red-600 hover:bg-red-700 text-white"
                    disabled={createOrganizationMutation.isPending}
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
              <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-4 sm:mb-6">Список организаций</h2>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">ID</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Наименование</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Места выдачи</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Дата создания</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Действия</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(organizations as Organization[]).map((org) => (
                      <tr key={org.id} className="border-b border-gray-100">
                        <td className="py-4 px-4 text-sm text-gray-900">{org.id.toString().padStart(3, '0')}</td>
                        <td className="py-4 px-4 text-sm font-medium text-gray-900">{org.name}</td>
                        <td className="py-4 px-4 text-sm text-gray-600">
                          {Array.isArray(org.locations) ? org.locations.join(', ') : 'Нет мест выдачи'}
                        </td>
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
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="text-red-600 hover:text-red-700"
                              onClick={() => handleDeleteOrganization(org.id)}
                              disabled={deleteOrganizationMutation.isPending}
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

              {/* Mobile Card View */}
              <div className="md:hidden space-y-3">
                {(organizations as Organization[]).map((org) => (
                  <div key={org.id} className="p-4 bg-gray-50 rounded-lg space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-sm font-semibold text-gray-900">{org.name}</p>
                        <p className="text-xs text-gray-600 mt-1">ID: {org.id.toString().padStart(3, '0')}</p>
                      </div>
                    </div>
                    <div className="space-y-1 text-xs">
                      <div>
                        <span className="text-gray-600">Места выдачи:</span>
                        <span className="ml-1 text-gray-900">{Array.isArray(org.locations) ? org.locations.join(', ') : 'Нет'}</span>
                      </div>
                      <div>
                        <span className="text-gray-600">Создано:</span>
                        <span className="ml-1 text-gray-900">{org.createdAt ? new Date(org.createdAt).toLocaleDateString('ru-RU') : '-'}</span>
                      </div>
                    </div>
                    <div className="flex gap-2 pt-2">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="flex-1 text-xs text-red-600 border-red-200"
                        onClick={() => handleEditOrganization(org)}
                      >
                        <Edit className="w-3 h-3 mr-1" />
                        Редактировать
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="flex-1 text-xs text-red-600 border-red-200"
                        onClick={() => handleDeleteOrganization(org.id)}
                        disabled={deleteOrganizationMutation.isPending}
                      >
                        <Trash2 className="w-3 h-3 mr-1" />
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
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Редактировать организацию</DialogTitle>
          </DialogHeader>
          
          <form onSubmit={editForm.handleSubmit(onEditSubmit)} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="edit-name" className="text-sm font-medium text-gray-700">
                Наименование организации
              </Label>
              <Input
                id="edit-name"
                placeholder="Введите наименование организации"
                className="w-full"
                {...editForm.register("name")}
              />
              {editForm.formState.errors.name && (
                <p className="text-sm text-red-600">{editForm.formState.errors.name.message}</p>
              )}
            </div>

            <div className="space-y-4">
              <Label className="text-sm font-medium text-gray-700">
                Места выдачи
              </Label>
              {editFields.map((field, index) => (
                <div key={field.id} className="flex space-x-2">
                  <Input
                    placeholder="Введите место выдачи"
                    className="flex-1"
                    {...editForm.register(`locations.${index}.address`)}
                  />
                  {editFields.length > 1 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removeEditLocation(index)}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              ))}
              {editForm.formState.errors.locations && (
                <p className="text-sm text-red-600">{editForm.formState.errors.locations.message}</p>
              )}
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={addEditLocation}
              className="w-full"
            >
              <Plus className="w-4 h-4 mr-2" />
              Добавить место выдачи
            </Button>

            <div className="flex space-x-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsEditDialogOpen(false)}
                className="flex-1"
              >
                Отмена
              </Button>
              <Button
                type="submit"
                className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                disabled={updateOrganizationMutation.isPending}
              >
                {updateOrganizationMutation.isPending ? "Сохранение..." : "Сохранить"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Fixed Footer - Left Bottom Corner */}
      <div className="fixed bottom-4 left-4 z-50 flex flex-col gap-2">
        <Link
          href="/admin/change-password"
          className="flex items-center space-x-2 px-4 py-2 bg-white rounded-lg shadow-lg border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
        >
          <Lock className="w-4 h-4" />
          <span>Изменить пароль</span>
        </Link>
        <Button
          onClick={logout}
          className="flex items-center justify-center space-x-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg shadow-lg"
          data-testid="button-logout"
        >
          <LogOut className="w-4 h-4" />
          <span>Выйти</span>
        </Button>
      </div>
    </div>
  );
};