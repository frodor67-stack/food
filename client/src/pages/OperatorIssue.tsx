import { useState, useEffect, useRef } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { apiRequest } from "@/lib/queryClient";
import { Search, Package, CheckCircle, Calendar, ArrowLeft, Camera, ScanLine, User } from "lucide-react";
import { format } from "date-fns";
import { ru, enUS, tr as trLocale } from "date-fns/locale";
import { Html5QrcodeScanner, Html5QrcodeScanType } from "html5-qrcode";
import type { PickupLocation } from "@shared/schema";
import { OperatorHeader } from "@/components/OperatorHeader";
import { useLanguage } from '@/context/LanguageContext';

interface Employee {
  fullName: string;
  employeeId: string;
  qrCode?: string;
}

interface Order {
  id: number;
  userId: number;
  mealType: string;
  menuLanguage?: string;
  pickupLocationId: number;
  date: string;
  status: string;
}

export default function OperatorIssue() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { t, language } = useLanguage();
  const [employeeId, setEmployeeId] = useState("");
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedPickupLocationId, setSelectedPickupLocationId] = useState<string>("");
  const [isScanning, setIsScanning] = useState(false);
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);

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

  const getMealTypeTranslation = (mealType: string): string => {
    const translations: Record<string, string> = {
      breakfast: t('order.breakfast'),
      lunch: t('order.lunch'),
      dinner: t('order.dinner'),
      night: t('order.nightShift')
    };
    return translations[mealType] || mealType;
  };

  if (!user || user.role !== "operator") {
    setLocation("/operator/login");
    return null;
  }

  const { data: pickupLocations = [] } = useQuery<PickupLocation[]>({
    queryKey: ['/api/pickup-locations', { organizationId: user.organizationId }],
    queryFn: async () => {
      const response = await fetch(`/api/pickup-locations?organizationId=${user.organizationId}`);
      if (!response.ok) throw new Error("Failed to fetch pickup locations");
      return response.json();
    },
    enabled: !!user.organizationId,
  });

  useEffect(() => {
    if (user.pickupLocationId && !selectedPickupLocationId && pickupLocations.length > 0) {
      setSelectedPickupLocationId(user.pickupLocationId.toString());
    }
  }, [user.pickupLocationId, selectedPickupLocationId, pickupLocations]);

  useEffect(() => {
    if (!isScanning) return;

    if (scannerRef.current) {
      scannerRef.current.clear();
      scannerRef.current = null;
    }

    const initScanner = async () => {
      try {
        const scanner = new Html5QrcodeScanner(
          "qr-reader",
          { 
            fps: 10,
            qrbox: { width: 250, height: 250 },
            supportedScanTypes: [Html5QrcodeScanType.SCAN_TYPE_CAMERA],
          },
          false
        );

        scanner.render(
          (decodedText) => {
            console.log('[QR SCANNER] Scanned text:', decodedText);
            scanner.clear();
            scannerRef.current = null;
            
            let employeeIdToSearch = '';
            
            try {
              const qrData = JSON.parse(decodedText);
              console.log('[QR SCANNER] Parsed QR data:', qrData);
              
              if (qrData.employeeId) {
                employeeIdToSearch = qrData.employeeId;
              } else {
                console.warn('[QR SCANNER] QR data missing employeeId field');
                employeeIdToSearch = decodedText;
              }
            } catch (e) {
              console.log('[QR SCANNER] Not JSON, using raw text');
              employeeIdToSearch = decodedText;
            }
            
            if (employeeIdToSearch) {
              // Нормализуем ID: удаляем ведущие нули
              const normalizedId = employeeIdToSearch.replace(/^0+/, '') || employeeIdToSearch;
              console.log('[QR SCANNER] Original:', employeeIdToSearch, 'Normalized:', normalizedId);
              console.log('[QR SCANNER] Searching for employee:', normalizedId);
              setEmployeeId(normalizedId);
              searchMutation.mutate(normalizedId);
              setIsScanning(false);
            } else {
              console.error('[QR SCANNER] No employee ID found in QR code');
              toast({
                title: t('operator.scannerError'),
                description: 'QR-код не содержит ID сотрудника',
                variant: "destructive",
              });
              setIsScanning(false);
            }
          },
          (errorMessage) => {
          }
        );

        scannerRef.current = scanner;
      } catch (err: any) {
        toast({
          title: t('operator.scannerError'),
          description: err.message || t('operator.scannerStartFailed'),
          variant: "destructive",
        });
        setIsScanning(false);
      }
    };

    initScanner();
  }, [isScanning]);

  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear();
        scannerRef.current = null;
      }
    };
  }, []);

  const startScanning = () => {
    if (!selectedPickupLocationId) {
      toast({
        title: t('operator.selectLocationFirst'),
        description: t('operator.mustSelectLocation'),
        variant: "destructive",
      });
      return;
    }

    setIsScanning(true);
  };

  const stopScanning = () => {
    if (scannerRef.current) {
      scannerRef.current.clear();
      scannerRef.current = null;
    }
    setIsScanning(false);
  };

  const searchMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest(
        `/api/operator/employee-orders/${id}?pickupLocationId=${selectedPickupLocationId}`,
        "GET"
      );
    },
    onSuccess: (data) => {
      setEmployee(data.employee);
      setOrders(data.orders);
      if (data.orders.length === 0) {
        toast({
          title: t('operator.noOrdersTitle'),
          description: `${t('employee.employee')} ${data.employee.fullName} ${t('operator.noActiveOrders')}`,
        });
      }
    },
    onError: (error: any) => {
      toast({
        title: t('operator.searchError'),
        description: error.message,
        variant: "destructive",
      });
      setEmployee(null);
      setOrders([]);
    },
  });

  const issueMutation = useMutation({
    mutationFn: async (orderId: number) => {
      return await apiRequest(`/api/operator/issue-order/${orderId}`, "POST");
    },
    onSuccess: (data, orderId) => {
      toast({
        title: t('operator.orderIssued'),
        description: `${t('common.order')} #${orderId} ${t('operator.orderIssuedSuccess')}`,
      });
      setOrders(orders.filter(order => order.id !== orderId));
    },
    onError: (error: any) => {
      toast({
        title: t('operator.issueError'),
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPickupLocationId) {
      toast({
        title: t('operator.selectLocationFirst'),
        description: t('operator.mustSelectLocationSearch'),
        variant: "destructive",
      });
      return;
    }
    if (employeeId.trim()) {
      // Нормализуем ID: удаляем ведущие нули
      const normalizedId = employeeId.trim().replace(/^0+/, '') || employeeId.trim();
      console.log('[MANUAL SEARCH] Original:', employeeId.trim(), 'Normalized:', normalizedId);
      searchMutation.mutate(normalizedId);
    }
  };

  const handleIssue = (orderId: number) => {
    issueMutation.mutate(orderId);
  };

  const handleReset = () => {
    setEmployeeId("");
    setEmployee(null);
    setOrders([]);
  };

  const activePickupLocations = pickupLocations.filter(loc => loc.active);

  return (
    <div className="min-h-screen bg-gray-50">
      <OperatorHeader
        title={t('operator.orders')}
        subtitle={user.fullName || undefined}
        actions={
          <Button
            onClick={() => setLocation("/operator/orders")}
            variant="outline"
            className="text-gray-700 border-gray-300"
            data-testid="button-back"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            {t('operator.backToList')}
          </Button>
        }
      />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Card className="mb-6 border-red-200 bg-red-50">
          <CardHeader>
            <CardTitle className="text-lg font-semibold flex items-center gap-2">
              <Package className="w-5 h-5" />
              {t('profile.pickupLocation')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Label htmlFor="location">{t('operator.selectPickupPoint')}</Label>
              <Select 
                value={selectedPickupLocationId} 
                onValueChange={setSelectedPickupLocationId}
              >
                <SelectTrigger 
                  id="location" 
                  className="h-11 bg-white"
                  data-testid="select-pickup-location"
                >
                  <SelectValue placeholder={t('order.selectPickupLocation')} />
                </SelectTrigger>
                <SelectContent>
                  {activePickupLocations.map((location) => (
                    <SelectItem key={location.id} value={location.id.toString()}>
                      {location.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {!selectedPickupLocationId && (
                <p className="text-sm text-red-600 mt-1">
                  {t('operator.selectLocationToStart')}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="mb-6 border-blue-200 bg-blue-50">
          <CardContent className="pt-6">
            <div className="space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 text-sm">
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-blue-600 flex-shrink-0" />
                  <span className="font-medium text-blue-900">{t('operator.dateLabel')}</span>
                </div>
                <span className="text-blue-700 font-semibold sm:ml-1">{format(new Date(), "d MMMM yyyy", { locale: getDateLocale() })}</span>
              </div>
              {user.allowedMealTypes && user.allowedMealTypes.length > 0 && (
                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 text-sm">
                  <span className="font-medium text-blue-900">{t('operator.allowedIssuePeriods')}:</span>
                  <span className="text-blue-700 font-semibold">
                    {user.allowedMealTypes.map(type => getMealTypeTranslation(type)).join(', ')}
                  </span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="mb-6 border-blue-200 bg-blue-50">
          <CardHeader>
            <CardTitle className="text-lg font-semibold flex items-center gap-2">
              <ScanLine className="w-5 h-5" />
              {t('operator.qrScanner')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {!isScanning ? (
                <Button
                  onClick={startScanning}
                  disabled={!selectedPickupLocationId}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white h-12"
                  data-testid="button-start-scanner"
                >
                  <Camera className="w-5 h-5 mr-2" />
                  {t('operator.enableQrScanner')}
                </Button>
              ) : (
                <div className="space-y-3">
                  <div 
                    id="qr-reader" 
                    className="w-full rounded-lg overflow-hidden"
                  />
                  <Button
                    onClick={stopScanning}
                    variant="outline"
                    className="w-full border-blue-600 text-blue-600 hover:bg-blue-50"
                    data-testid="button-stop-scanner"
                  >
                    {t('operator.disableScanner')}
                  </Button>
                </div>
              )}
              <p className="text-sm text-gray-600 text-center">
                {t('operator.qrScanInstructions')}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-lg font-semibold flex items-center gap-2">
              <Search className="w-5 h-5" />
              {t('operator.searchEmployee')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSearch} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="employeeId">
                  {t('operator.employeeIdNumber')}
                </Label>
                <div className="flex gap-2">
                  <Input
                    id="employeeId"
                    type="text"
                    placeholder={t('auth.enterEmployeeId')}
                    value={employeeId}
                    onChange={(e) => setEmployeeId(e.target.value)}
                    className="flex-1 h-11"
                    data-testid="input-employee-id"
                  />
                  <Button
                    type="submit"
                    disabled={!employeeId.trim() || !selectedPickupLocationId || searchMutation.isPending}
                    className="bg-red-600 hover:bg-red-700 text-white"
                    data-testid="button-search"
                  >
                    {searchMutation.isPending ? t('operator.searching') : t('operator.find')}
                  </Button>
                </div>
              </div>
              <p className="text-sm text-gray-500">
                {t('operator.enterIdOrScanQr')}
              </p>
            </form>
          </CardContent>
        </Card>

        {employee && (
          <Card className="mb-6 border-green-200 bg-green-50">
            <CardContent className="pt-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <div className="flex items-center gap-4 flex-1 w-full">
                  <div className="w-12 h-12 bg-green-600 rounded-full flex items-center justify-center flex-shrink-0">
                    <User className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-semibold text-gray-900 truncate">{employee.fullName}</h3>
                    <p className="text-sm text-gray-600">{t('operator.employeeIdShort')} {employee.employeeId}</p>
                  </div>
                </div>
                <Button
                  onClick={handleReset}
                  variant="outline"
                  size="sm"
                  className="w-full sm:w-auto"
                  data-testid="button-reset"
                >
                  {t('operator.newSearch')}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {orders.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-semibold flex items-center gap-2">
                <Package className="w-5 h-5" />
                {t('operator.ordersToIssue')} ({orders.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 bg-white border border-gray-200 rounded-lg hover:border-gray-300 transition-colors"
                    data-testid={`order-card-${order.id}`}
                  >
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="font-semibold text-gray-900">
                          {t('common.order')} #{order.id}
                        </span>
                        <Badge className="bg-blue-100 text-blue-800">
                          {getMealTypeTranslation(order.mealType)}
                        </Badge>
                        {order.menuLanguage && (
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span 
                                  className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200"
                                  data-testid={`badge-menu-${order.id}`}
                                >
                                  {order.menuLanguage === 'russian' ? 'RU' : 'TR'}
                                </span>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>{t(order.menuLanguage === 'russian' ? 'order.russianMenu' : 'order.turkishMenu')}</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        )}
                      </div>
                      <div className="flex items-center gap-1 text-sm text-gray-600">
                        <Calendar className="w-4 h-4 flex-shrink-0" />
                        {format(new Date(order.date), "d MMMM yyyy", { locale: getDateLocale() })}
                      </div>
                    </div>
                    <Button
                      onClick={() => handleIssue(order.id)}
                      disabled={issueMutation.isPending}
                      className="bg-green-600 hover:bg-green-700 text-white w-full sm:w-auto"
                      data-testid={`button-issue-${order.id}`}
                    >
                      <CheckCircle className="w-4 h-4 mr-2" />
                      {t('operator.issue')}
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {employee && orders.length === 0 && (
          <Card>
            <CardContent className="pt-12 pb-12 text-center">
              <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 text-lg">
                {t('operator.noActiveOrders')}
              </p>
              <p className="text-gray-400 text-sm mt-2">
                {t('operator.tryAnotherEmployee')}
              </p>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
