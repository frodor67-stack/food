import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { MapPin, FileText, Download, Calendar } from "lucide-react";
import { format } from "date-fns";
import { ru, enUS, tr } from "date-fns/locale";
import type { PickupLocation } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/context/LanguageContext";
import { LoadingDialog } from "@/components/LoadingDialog";
import * as XLSX from "xlsx";

interface SummaryReportPickupLocation {
  name: string;
  total: number;
  lunchRussian: number;
  lunchTurkish: number;
  dinnerRussian: number;
  dinnerTurkish: number;
  breakfastRussian: number;
  breakfastTurkish: number;
}

interface SummaryReportLocation {
  id: number | string;
  name: string;
  pickupLocations: SummaryReportPickupLocation[];
  subtotal: {
    total: number;
    lunchRussian: number;
    lunchTurkish: number;
    dinnerRussian: number;
    dinnerTurkish: number;
    breakfastRussian: number;
    breakfastTurkish: number;
  };
}

interface SummaryReportResponse {
  meta: {
    generatedAt: string;
    period: { startDate: string; endDate: string };
    totalOrders: number;
    filters: {
      mealTypes: string[];
      pickupLocationIds: number[];
    };
  };
  locations: SummaryReportLocation[];
  grandTotal: {
    total: number;
    lunchRussian: number;
    lunchTurkish: number;
    dinnerRussian: number;
    dinnerTurkish: number;
    breakfastRussian: number;
    breakfastTurkish: number;
  };
}

interface DetailedReportData {
  id: number;
  organization: string;
  organizationCode: string;
  location: string;
  employeeId: string;
  employeeName: string;
  mealType: string;
  date: string;
  status: string;
  totalAmount: string;
  createdAt: Date;
  deliveryTime?: Date | null;
  menuLanguage?: string;
}

interface DetailedReportResponse {
  meta: {
    generatedAt: string;
    period: { startDate: string; endDate: string };
    totalRecords: number;
    filters: {
      mealType: string;
      pickupLocationId: number;
    };
  };
  data: DetailedReportData[];
}

interface OperatorReportsProps {
  pickupLocations: PickupLocation[];
  selectedPickupLocationId?: string;
}

export const OperatorReports = ({ pickupLocations, selectedPickupLocationId }: OperatorReportsProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { t, language } = useLanguage();
  const [activeTab, setActiveTab] = useState<"summary" | "detailed">("summary");
  const [summaryData, setSummaryData] = useState<SummaryReportResponse | null>(null);
  const [detailedData, setDetailedData] = useState<DetailedReportResponse | null>(null);
  const [selectedPickupForDetailed, setSelectedPickupForDetailed] = useState<string>(selectedPickupLocationId || "");
  const [isExportingExcel, setIsExportingExcel] = useState(false);
  
  // Period selection
  const currentDate = new Date().toISOString().split('T')[0];
  const [startDate, setStartDate] = useState<string>(currentDate);
  const [endDate, setEndDate] = useState<string>(currentDate);

  const getDateLocale = () => {
    switch (language) {
      case 'tr': return tr;
      case 'en': return enUS;
      case 'ru':
      default: return ru;
    }
  };

  function getCurrentMealType(): string {
    const now = new Date();
    const hours = now.getHours();
    
    if (hours >= 7 && hours < 11) {
      return 'breakfast';
    } else if (hours >= 11 && hours < 17) {
      return 'lunch';
    } else if (hours >= 17 && hours < 22) {
      return 'dinner';
    } else {
      return 'night';
    }
  }

  const handleResetPeriod = () => {
    setStartDate(currentDate);
    setEndDate(currentDate);
  };

  // Mutation для сводного отчета
  const summaryMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('/api/operator/reports/summary', 'POST', {
        startDate: startDate,
        endDate: endDate,
      });
      return response as SummaryReportResponse;
    },
    onSuccess: (data) => {
      setSummaryData(data);
    },
    onError: (error: Error) => {
      toast({
        title: t('common.error'),
        description: error.message || t('common.error'),
        variant: "destructive",
      });
    },
  });

  // Mutation для детального отчета
  const detailedMutation = useMutation({
    mutationFn: async ({ pickupLocationId }: { pickupLocationId: string }) => {
      const response = await apiRequest('/api/operator/reports/detailed', 'POST', {
        startDate: startDate,
        endDate: endDate,
        mealType: getCurrentMealType(),
        pickupLocationId,
      });
      return response as DetailedReportResponse;
    },
    onSuccess: (data) => {
      setDetailedData(data);
    },
    onError: (error: Error) => {
      toast({
        title: t('common.error'),
        description: error.message || t('common.error'),
        variant: "destructive",
      });
    },
  });

  // Автоматическая загрузка сводного отчета при монтировании и изменении периода
  useEffect(() => {
    summaryMutation.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startDate, endDate]);

  // Загружаем детальный отчет при выборе места выдачи или изменении периода
  useEffect(() => {
    if (selectedPickupForDetailed && activeTab === "detailed") {
      detailedMutation.mutate({ pickupLocationId: selectedPickupForDetailed });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPickupForDetailed, activeTab, startDate, endDate]);

  const handleExportSummary = () => {
    if (!summaryData) return;

    setIsExportingExcel(true);
    try {
      const ws_data: any[] = [];
      
      // Заголовок
      ws_data.push([t('operator.summaryReportTitle')]);
      ws_data.push([`${t('operator.period')}: ${format(new Date(summaryData.meta.period.startDate), 'd MMMM yyyy', { locale: getDateLocale() })}`]);
      ws_data.push([]);

      // Для каждого местоположения
      summaryData.locations.forEach(location => {
        ws_data.push([location.name]);
        ws_data.push([
          t('operator.pickupPoint'), 
          t('operator.total'), 
          t('operator.lunchRu'), 
          t('operator.lunchTr'), 
          t('operator.dinnerRu'), 
          t('operator.dinnerTr'), 
          t('operator.breakfastRu'), 
          t('operator.breakfastTr')
        ]);
        
        location.pickupLocations.forEach(pl => {
          ws_data.push([
            pl.name,
            pl.total,
            pl.lunchRussian,
            pl.lunchTurkish,
            pl.dinnerRussian,
            pl.dinnerTurkish,
            pl.breakfastRussian,
            pl.breakfastTurkish,
          ]);
        });

        // Подытог
        ws_data.push([
          t('operator.subtotal'),
          location.subtotal.total,
          location.subtotal.lunchRussian,
          location.subtotal.lunchTurkish,
          location.subtotal.dinnerRussian,
          location.subtotal.dinnerTurkish,
          location.subtotal.breakfastRussian,
          location.subtotal.breakfastTurkish,
        ]);
        ws_data.push([]);
      });

      // Общий итог
      ws_data.push([
        t('operator.grandTotal'),
        summaryData.grandTotal.total,
        summaryData.grandTotal.lunchRussian,
        summaryData.grandTotal.lunchTurkish,
        summaryData.grandTotal.dinnerRussian,
        summaryData.grandTotal.dinnerTurkish,
        summaryData.grandTotal.breakfastRussian,
        summaryData.grandTotal.breakfastTurkish,
      ]);

      const ws = XLSX.utils.aoa_to_sheet(ws_data);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, t('operator.summaryReport'));
      XLSX.writeFile(wb, `summary_report_${startDate}_${endDate}.xlsx`);
    } finally {
      setIsExportingExcel(false);
    }
  };

  const handleExportDetailed = () => {
    if (!detailedData) return;

    setIsExportingExcel(true);
    try {
      const ws_data = [
        [t('operator.detailedReportTitle')],
        [`${t('operator.date')}: ${format(new Date(detailedData.meta.period.startDate), 'd MMMM yyyy', { locale: getDateLocale() })}`],
        [],
        [
          'ID', 
          t('operator.organization'), 
          t('operator.pickupPoint'), 
          t('operator.employeeNumber'), 
          t('operator.fullName'), 
          t('operator.orderType'), 
          t('common.status')
        ],
        ...detailedData.data.map(row => [
          row.id,
          row.organization,
          row.location,
          row.employeeId,
          row.employeeName,
          getMealTypeLabel(row.mealType),
          row.status === 'picked_up' ? t('operator.statusIssued') : t('operator.statusConfirmed'),
        ]),
      ];

      const ws = XLSX.utils.aoa_to_sheet(ws_data);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, t('operator.detailedReport'));
      XLSX.writeFile(wb, `detailed_report_${startDate}_${endDate}.xlsx`);
    } finally {
      setIsExportingExcel(false);
    }
  };

  const getMealTypeLabel = (mealType: string) => {
    switch (mealType) {
      case 'breakfast': return t('order.breakfast');
      case 'lunch': return t('order.lunch');
      case 'dinner': return t('order.dinner');
      case 'night': return t('order.nightShift');
      default: return mealType;
    }
  };

  return (
    <Card>
      <CardContent className="p-6">
        {/* Period Selection */}
        <div className="mb-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
          <div className="flex flex-col sm:flex-row sm:items-end gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('operator.fromDate')}
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                data-testid="input-start-date"
              />
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('operator.toDate')}
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                data-testid="input-end-date"
              />
            </div>
            <Button
              onClick={handleResetPeriod}
              variant="outline"
              size="default"
              data-testid="button-reset-period"
            >
              {t('operator.resetFilter')}
            </Button>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "summary" | "detailed")}>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <TabsList className="grid w-full sm:w-auto grid-cols-2">
              <TabsTrigger value="summary" data-testid="tab-summary-report">
                <FileText className="w-4 h-4 mr-2" />
                {t('operator.summaryReport')}
              </TabsTrigger>
              <TabsTrigger value="detailed" data-testid="tab-detailed-report">
                <Calendar className="w-4 h-4 mr-2" />
                {t('operator.detailedReport')}
              </TabsTrigger>
            </TabsList>

            {activeTab === "summary" && summaryData && (
              <Button
                onClick={handleExportSummary}
                variant="outline"
                size="sm"
                data-testid="button-export-summary"
              >
                <Download className="w-4 h-4 mr-2" />
                {t('operator.export')}
              </Button>
            )}

            {activeTab === "detailed" && detailedData && (
              <Button
                onClick={handleExportDetailed}
                variant="outline"
                size="sm"
                data-testid="button-export-detailed"
              >
                <Download className="w-4 h-4 mr-2" />
                {t('operator.export')}
              </Button>
            )}
          </div>

          <TabsContent value="summary" className="mt-0">
            {summaryMutation.isPending ? (
              <div className="space-y-3">
                {[...Array(3)].map((_, i) => (
                  <Skeleton key={i} className="h-32 w-full" />
                ))}
              </div>
            ) : summaryData ? (
              <>
                {/* Report Meta Info */}
                <div className="bg-gray-50 rounded-lg p-4 mb-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <p className="text-xs text-gray-500">{t('operator.date')}</p>
                      <p className="text-sm font-medium text-gray-900">
                        {format(new Date(summaryData.meta.period.startDate), 'd MMMM yyyy', { locale: getDateLocale() })}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">{t('operator.totalOrders')}</p>
                      <p className="text-sm font-medium text-gray-900">{summaryData.grandTotal.total}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">{t('operator.locations')}</p>
                      <p className="text-sm font-medium text-gray-900">{summaryData.locations.length}</p>
                    </div>
                  </div>
                </div>

                {summaryData.locations.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-gray-500">{t('operator.noDataToday')}</p>
                  </div>
                ) : (
                  <div className="space-y-8">
                    {summaryData.locations.map((location) => (
                      <div key={location.id} className="border border-gray-200 rounded-lg overflow-hidden">
                        {/* Location Header */}
                        <div className="bg-red-50 border-b border-red-100 px-6 py-4">
                          <div className="flex items-center gap-3">
                            <MapPin className="w-5 h-5 text-red-600" />
                            <div>
                              <h3 className="text-base font-semibold text-gray-900">{location.name}</h3>
                            </div>
                          </div>
                        </div>

                        {/* Pickup Locations Table */}
                        <div className="overflow-x-auto">
                          <table className="w-full">
                            <thead>
                              <tr className="border-b border-gray-200 bg-gray-50">
                                <th className="text-left py-3 px-6 text-sm font-medium text-gray-700">{t('operator.pickupPoint')}</th>
                                <th className="text-center py-3 px-4 text-sm font-medium text-gray-700">{t('operator.total')}</th>
                                <th className="text-center py-3 px-4 text-sm font-medium text-gray-700">{t('operator.lunchRu')}</th>
                                <th className="text-center py-3 px-4 text-sm font-medium text-gray-700">{t('operator.lunchTr')}</th>
                                <th className="text-center py-3 px-4 text-sm font-medium text-gray-700">{t('operator.dinnerRu')}</th>
                                <th className="text-center py-3 px-4 text-sm font-medium text-gray-700">{t('operator.dinnerTr')}</th>
                                <th className="text-center py-3 px-4 text-sm font-medium text-gray-700">{t('operator.breakfastRu')}</th>
                                <th className="text-center py-3 px-4 text-sm font-medium text-gray-700">{t('operator.breakfastTr')}</th>
                              </tr>
                            </thead>
                            <tbody>
                              {location.pickupLocations.map((pickupLoc, idx) => (
                                <tr key={idx} className="border-b border-gray-100 hover:bg-gray-50">
                                  <td className="py-3 px-6 text-sm text-gray-900">{pickupLoc.name}</td>
                                  <td className="py-3 px-4 text-sm text-center font-medium text-gray-900">{pickupLoc.total}</td>
                                  <td className="py-3 px-4 text-sm text-center text-gray-600">{pickupLoc.lunchRussian ?? 0}</td>
                                  <td className="py-3 px-4 text-sm text-center text-gray-600">{pickupLoc.lunchTurkish ?? 0}</td>
                                  <td className="py-3 px-4 text-sm text-center text-gray-600">{pickupLoc.dinnerRussian ?? 0}</td>
                                  <td className="py-3 px-4 text-sm text-center text-gray-600">{pickupLoc.dinnerTurkish ?? 0}</td>
                                  <td className="py-3 px-4 text-sm text-center text-gray-600">{pickupLoc.breakfastRussian ?? 0}</td>
                                  <td className="py-3 px-4 text-sm text-center text-gray-600">{pickupLoc.breakfastTurkish ?? 0}</td>
                                </tr>
                              ))}
                              {/* Subtotal Row */}
                              <tr className="bg-red-50 border-t-2 border-red-200 font-semibold">
                                <td className="py-3 px-6 text-sm text-gray-900">{t('operator.subtotalFor')} {location.name}</td>
                                <td className="py-3 px-4 text-sm text-center text-gray-900">{location.subtotal.total}</td>
                                <td className="py-3 px-4 text-sm text-center text-gray-900">{location.subtotal.lunchRussian ?? 0}</td>
                                <td className="py-3 px-4 text-sm text-center text-gray-900">{location.subtotal.lunchTurkish ?? 0}</td>
                                <td className="py-3 px-4 text-sm text-center text-gray-900">{location.subtotal.dinnerRussian ?? 0}</td>
                                <td className="py-3 px-4 text-sm text-center text-gray-900">{location.subtotal.dinnerTurkish ?? 0}</td>
                                <td className="py-3 px-4 text-sm text-center text-gray-900">{location.subtotal.breakfastRussian ?? 0}</td>
                                <td className="py-3 px-4 text-sm text-center text-gray-900">{location.subtotal.breakfastTurkish ?? 0}</td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ))}

                    {/* Grand Total */}
                    <div className="bg-red-100 rounded-lg p-6">
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead>
                            <tr className="border-b-2 border-red-300">
                              <th className="text-left py-2 text-base font-bold text-gray-900">{t('operator.grandTotal')}</th>
                              <th className="text-center py-2 px-4 text-base font-bold text-gray-900">{summaryData.grandTotal.total}</th>
                              <th className="text-center py-2 px-4 text-base font-bold text-gray-900">{summaryData.grandTotal.lunchRussian ?? 0}</th>
                              <th className="text-center py-2 px-4 text-base font-bold text-gray-900">{summaryData.grandTotal.lunchTurkish ?? 0}</th>
                              <th className="text-center py-2 px-4 text-base font-bold text-gray-900">{summaryData.grandTotal.dinnerRussian ?? 0}</th>
                              <th className="text-center py-2 px-4 text-base font-bold text-gray-900">{summaryData.grandTotal.dinnerTurkish ?? 0}</th>
                              <th className="text-center py-2 px-4 text-base font-bold text-gray-900">{summaryData.grandTotal.breakfastRussian ?? 0}</th>
                              <th className="text-center py-2 px-4 text-base font-bold text-gray-900">{summaryData.grandTotal.breakfastTurkish ?? 0}</th>
                            </tr>
                          </thead>
                        </table>
                      </div>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-8">
                <p className="text-gray-500">{t('operator.loadReport')}</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="detailed" className="mt-0">
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('operator.pickupPoint')}
              </label>
              <Select
                value={selectedPickupForDetailed}
                onValueChange={setSelectedPickupForDetailed}
              >
                <SelectTrigger className="w-full sm:w-64" data-testid="select-pickup-location-detailed">
                  <SelectValue placeholder={t('operator.selectPickupLocation')} />
                </SelectTrigger>
                <SelectContent>
                  {pickupLocations.map((loc) => (
                    <SelectItem key={loc.id} value={loc.id.toString()}>
                      {loc.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {!selectedPickupForDetailed ? (
              <div className="text-center py-8">
                <p className="text-gray-500">{t('operator.selectPickupLocation')}</p>
              </div>
            ) : detailedMutation.isPending ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : detailedData ? (
              <>
                {/* Report Meta Info */}
                <div className="bg-gray-50 rounded-lg p-4 mb-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <p className="text-xs text-gray-500">{t('operator.date')}</p>
                      <p className="text-sm font-medium text-gray-900">
                        {format(new Date(detailedData.meta.period.startDate), 'd MMMM yyyy', { locale: getDateLocale() })}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">{t('operator.issuePeriod')}</p>
                      <p className="text-sm font-medium text-gray-900">
                        {getMealTypeLabel(detailedData.meta.filters.mealType)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">{t('operator.totalOrders')}</p>
                      <p className="text-sm font-medium text-gray-900">{detailedData.meta.totalRecords}</p>
                    </div>
                  </div>
                </div>

                {detailedData.data.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-gray-500">{t('operator.noOrdersThisPeriod')}</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full border border-gray-200 rounded-lg">
                      <thead>
                        <tr className="bg-gray-50 border-b border-gray-200">
                          <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">ID</th>
                          <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">{t('operator.organization')}</th>
                          <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">{t('operator.pickupPoint')}</th>
                          <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">{t('operator.employeeNumber')}</th>
                          <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">{t('operator.fullName')}</th>
                          <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">{t('operator.orderType')}</th>
                          <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">{t('common.status')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {detailedData.data.map((row) => (
                          <tr key={row.id} className="border-b border-gray-100 hover:bg-gray-50">
                            <td className="py-3 px-4 text-sm text-gray-900">{row.id}</td>
                            <td className="py-3 px-4 text-sm text-gray-900">{row.organization}</td>
                            <td className="py-3 px-4 text-sm text-gray-900">{row.location}</td>
                            <td className="py-3 px-4 text-sm text-gray-900">{row.employeeId}</td>
                            <td className="py-3 px-4 text-sm text-gray-900">{row.employeeName}</td>
                            <td className="py-3 px-4 text-sm text-gray-900">{getMealTypeLabel(row.mealType)}</td>
                            <td className="py-3 px-4 text-sm text-gray-900">
                              {row.status === 'picked_up' ? t('operator.statusIssued') : t('operator.statusConfirmed')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-8">
                <p className="text-gray-500">{t('operator.loadReport')}</p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
      
      <LoadingDialog
        open={isExportingExcel}
        title={t('reports.exportingExcel')}
        description={t('reports.exportingExcelDesc')}
      />
    </Card>
  );
};
