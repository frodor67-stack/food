import { useState, useMemo, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Package, Calendar, FileText } from "lucide-react";
import { format } from "date-fns";
import { ru, enUS, tr as trLocale } from "date-fns/locale";
import type { PickupLocation, Location } from "@shared/schema";
import { OperatorHeader } from "@/components/OperatorHeader";
import { useLanguage } from '@/context/LanguageContext';

const statusColors: Record<string, string> = {
  confirmed: "bg-blue-100 text-blue-800",
  picked_up: "bg-green-100 text-green-800"
};

const STORAGE_KEY_PICKUP_LOCATION = 'operator_selected_pickup_location';

export default function OperatorOrders() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedPickupLocationId, setSelectedPickupLocationId] = useState<string>(() => {
    // Загружаем сохраненное значение из localStorage при инициализации
    return localStorage.getItem(STORAGE_KEY_PICKUP_LOCATION) || "";
  });
  const { t, language } = useLanguage();
  
  // Получаем локаль date-fns на основе выбранного языка
  const getDateLocale = () => {
    switch (language) {
      case 'en':
        return enUS;
      case 'tr':
        return trLocale;
      default:
        return ru;
    }
  };

  function getCurrentMealTypeInfo(): { type: string; label: string; timeRange: string } {
    const now = new Date();
    const hours = now.getHours();
    
    if (hours >= 7 && hours < 11) {
      return { type: 'breakfast', label: t('order.breakfast'), timeRange: '7:00 - 11:00' };
    } else if (hours >= 11 && hours < 17) {
      return { type: 'lunch', label: t('order.lunch'), timeRange: '11:00 - 17:00' };
    } else if (hours >= 17 && hours < 22) {
      return { type: 'dinner', label: t('order.dinner'), timeRange: '17:00 - 22:00' };
    } else {
      return { type: 'night', label: t('order.nightShift'), timeRange: '22:00 - 7:00' };
    }
  }
  
  const currentMealInfo = getCurrentMealTypeInfo();

  // Если пользователь не оператор, перенаправляем
  if (!user || user.role !== "operator") {
    setLocation("/operator/login");
    return null;
  }

  // Получаем все активные места выдачи
  const { data: pickupLocations = [] } = useQuery<PickupLocation[]>({
    queryKey: ["/api/pickup-locations"],
  });

  // Получаем все местоположения (locations)
  const { data: locations = [] } = useQuery<Location[]>({
    queryKey: ["/api/locations"],
  });

  // Фильтруем места выдачи по разрешенным местоположениям оператора
  const activePickupLocations = useMemo(() => {
    const activeLocations = pickupLocations.filter(loc => loc.active);
    
    // Если у оператора есть ограничения по местоположениям
    if (user.allowedLocationIds && user.allowedLocationIds.length > 0) {
      return activeLocations.filter(pl => 
        pl.locationId && user.allowedLocationIds!.includes(pl.locationId)
      );
    }
    
    // Если нет ограничений, показываем все активные места выдачи
    return activeLocations;
  }, [pickupLocations, user.allowedLocationIds]);

  // Получаем заказы для выбранного места выдачи
  const { data: orders, isLoading } = useQuery({
    queryKey: ["/api/operator/orders", selectedPickupLocationId, statusFilter],
    enabled: !!selectedPickupLocationId,
    queryFn: async () => {
      const params = new URLSearchParams({
        pickupLocationId: selectedPickupLocationId,
      });
      
      if (statusFilter !== "all") {
        params.append("status", statusFilter);
      }
      
      const response = await fetch(`/api/operator/orders?${params}`);
      if (!response.ok) throw new Error("Failed to fetch orders");
      return response.json();
    },
  });

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <OperatorHeader
        title={t('operator.panel')}
        subtitle={user.fullName || undefined}
        pickupLocations={activePickupLocations}
        selectedPickupLocationId={selectedPickupLocationId}
        onPickupLocationChange={setSelectedPickupLocationId}
        actions={
          <>
            <Button
              onClick={() => setLocation("/operator/reports")}
              variant="outline"
              className="mr-2"
              data-testid="button-reports"
            >
              <FileText className="w-4 h-4 mr-2" />
              Отчеты
            </Button>
            <Button
              onClick={() => setLocation("/operator/issue")}
              className="bg-red-600 hover:bg-red-700 text-white"
              data-testid="button-issue-orders"
            >
              <Package className="w-4 h-4 mr-2" />
              {t('operator.issueOrder')}
            </Button>
          </>
        }
      />

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Card>
          <CardHeader>
            <div className="flex flex-col gap-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <CardTitle className="text-xl font-semibold">
                  {t('operator.ordersList')}
                </CardTitle>
                
                <div className="flex flex-col sm:flex-row gap-2">
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-full sm:w-48" data-testid="select-status-filter">
                      <SelectValue placeholder={t('operator.statusFilter')} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t('operator.allStatuses')}</SelectItem>
                      <SelectItem value="confirmed">{t('myOrders.status.confirmed')}</SelectItem>
                      <SelectItem value="picked_up">{t('myOrders.status.picked_up')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-sm">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-blue-600 flex-shrink-0" />
                    <span className="font-medium text-blue-900">{t('operator.currentPeriod')}:</span>
                    <span className="text-blue-700 font-semibold">{currentMealInfo.label}</span>
                  </div>
                  <div className="flex items-center gap-2 sm:ml-2">
                    <span className="text-blue-600">({currentMealInfo.timeRange})</span>
                    <span className="text-blue-600 hidden sm:inline">•</span>
                    <span className="text-blue-600 font-medium">{format(new Date(), "d MMMM yyyy", { locale: getDateLocale() })}</span>
                  </div>
                </div>
              </div>
            </div>
          </CardHeader>
          
          <CardContent>
            {!selectedPickupLocationId ? (
              <div className="text-center py-12 text-gray-500">
                <Package className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                <p className="text-lg font-medium">{t('operator.selectLocationToStart')}</p>
              </div>
            ) : isLoading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-32 w-full" />
                ))}
              </div>
            ) : orders && orders.length > 0 ? (
              <>
                {/* Desktop view - Table */}
                <div className="hidden md:block overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t('myOrders.id')}</TableHead>
                        <TableHead>{t('operator.employee')}</TableHead>
                        <TableHead>{t('operator.employeeNumber')}</TableHead>
                        <TableHead>{t('operator.mealType')}</TableHead>
                        <TableHead>{t('myOrders.date')}</TableHead>
                        <TableHead>{t('common.status')}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {orders.map((order: any) => (
                        <TableRow key={order.id} data-testid={`row-order-${order.id}`}>
                          <TableCell className="font-medium">#{order.id}</TableCell>
                          <TableCell>{order.user?.fullName || "—"}</TableCell>
                          <TableCell>{order.user?.employeeId || "—"}</TableCell>
                          <TableCell>{t(`order.${order.mealType}` as any)}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Calendar className="w-4 h-4 text-gray-500" />
                              {format(new Date(order.date), "dd.MM.yyyy")}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge 
                              className={statusColors[order.status] || "bg-gray-100 text-gray-800"}
                              data-testid={`status-${order.id}`}
                            >
                              {t(`myOrders.status.${order.status}` as any)}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Mobile view - Cards */}
                <div className="md:hidden space-y-3">
                  {orders.map((order: any) => (
                    <Card key={order.id} className="border-l-4 border-l-blue-500" data-testid={`card-order-${order.id}`}>
                      <CardContent className="pt-4 space-y-2">
                        <div className="flex justify-between items-start">
                          <div className="font-semibold text-lg">#{order.id}</div>
                          <Badge 
                            className={statusColors[order.status] || "bg-gray-100 text-gray-800"}
                            data-testid={`status-${order.id}`}
                          >
                            {t(`myOrders.status.${order.status}` as any)}
                          </Badge>
                        </div>
                        
                        <div className="space-y-1 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-600">{t('operator.employee')}:</span>
                            <span className="font-medium">{order.user?.fullName || "—"}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">{t('operator.employeeNumber')}:</span>
                            <span className="font-medium">{order.user?.employeeId || "—"}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">{t('operator.mealType')}:</span>
                            <span className="font-medium">{t(`order.${order.mealType}` as any)}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-gray-600">{t('myOrders.date')}:</span>
                            <div className="flex items-center gap-1">
                              <Calendar className="w-4 h-4 text-gray-500" />
                              <span className="font-medium">{format(new Date(order.date), "dd.MM.yyyy")}</span>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </>
            ) : (
              <div className="text-center py-12">
                <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500 text-lg">
                  {t('operator.noOrders')}
                </p>
                <p className="text-gray-400 text-sm mt-2">
                  {t('operator.tryChangingFilters')}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
