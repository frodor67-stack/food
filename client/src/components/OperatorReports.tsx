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
import * as ExcelJS from "exceljs";

interface SummaryReportPickupLocation {
  name: string;
  total: number;
  lunchRussian: number;
  lunchTurkish: number;
  dinnerRussian: number;
  dinnerTurkish: number;
  breakfastRussian: number;
  breakfastTurkish: number;
  nightRussian: number;
  nightTurkish: number;
  totalRussian: number;
  totalTurkish: number;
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
    nightRussian: number;
    nightTurkish: number;
    totalRussian: number;
    totalTurkish: number;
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
    nightRussian: number;
    nightTurkish: number;
    totalRussian: number;
    totalTurkish: number;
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

interface OrganizationSummary {
  id: number | string;
  name: string;
  code: string;
  breakfastRussian: number;
  breakfastTurkish: number;
  lunchRussian: number;
  lunchTurkish: number;
  dinnerRussian: number;
  dinnerTurkish: number;
  nightRussian: number;
  nightTurkish: number;
  totalRussian: number;
  totalTurkish: number;
  total: number;
}

interface OrganizationReportResponse {
  startDate: string;
  endDate: string;
  organizations: OrganizationSummary[];
  grandTotal: {
    total: number;
    breakfastRussian: number;
    breakfastTurkish: number;
    lunchRussian: number;
    lunchTurkish: number;
    dinnerRussian: number;
    dinnerTurkish: number;
    nightRussian: number;
    nightTurkish: number;
    totalRussian: number;
    totalTurkish: number;
  };
  totalOrders: number;
  meta: {
    generatedAt: string;
    period: { startDate: string; endDate: string };
    filters: {
      mealTypes: string[];
      pickupLocationIds: number[];
    };
  };
}

interface OperatorReportsProps {
  pickupLocations: PickupLocation[];
  selectedPickupLocationId?: string;
}

export const OperatorReports = ({ pickupLocations, selectedPickupLocationId }: OperatorReportsProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { t, language } = useLanguage();
  const [activeTab, setActiveTab] = useState<"summary" | "detailed" | "organizations">("summary");
  const [summaryData, setSummaryData] = useState<SummaryReportResponse | null>(null);
  const [detailedData, setDetailedData] = useState<DetailedReportResponse | null>(null);
  const [organizationData, setOrganizationData] = useState<OrganizationReportResponse | null>(null);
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

  // Mutation для отчета по организациям
  const organizationMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('/api/operator/reports/organization-summary', 'POST', {
        startDate: startDate,
        endDate: endDate,
      });
      return response as OrganizationReportResponse;
    },
    onSuccess: (data) => {
      setOrganizationData(data);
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

  // Загружаем отчет по организациям при переключении вкладки или изменении периода
  useEffect(() => {
    if (activeTab === "organizations") {
      organizationMutation.mutate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, startDate, endDate]);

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
          t('operator.breakfastTr'),
          t('operator.nightRu'),
          t('operator.nightTr'),
          t('operator.totalRussian'),
          t('operator.totalTurkish')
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
            pl.nightRussian,
            pl.nightTurkish,
            pl.totalRussian,
            pl.totalTurkish,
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
          location.subtotal.nightRussian,
          location.subtotal.nightTurkish,
          location.subtotal.totalRussian,
          location.subtotal.totalTurkish,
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
        summaryData.grandTotal.nightRussian,
        summaryData.grandTotal.nightTurkish,
        summaryData.grandTotal.totalRussian,
        summaryData.grandTotal.totalTurkish,
      ]);

      console.log("Excel data prepared, count:", ws_data.length);
      const ws = XLSX.utils.aoa_to_sheet(ws_data);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, t('operator.summaryReport'));

      // Сохранение файла через ручной метод v4
      const fileName = `summary_report_${startDate}_${endDate}.xlsx`;
      console.log("Generating Excel buffer for summary report...");
      const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
      const blob = new Blob([wbout], { type: 'application/octet-stream' });
      const url = window.URL.createObjectURL(blob);

      console.log("Saving summary report (v4):", fileName);

      const downloadLink = document.createElement('a');
      downloadLink.style.display = 'none';
      document.body.appendChild(downloadLink);

      downloadLink.href = url;
      downloadLink.setAttribute('download', fileName);
      downloadLink.download = fileName;

      // Небольшая задержка перед кликом для надежности
      setTimeout(() => {
        downloadLink.click();

        setTimeout(() => {
          document.body.removeChild(downloadLink);
          window.URL.revokeObjectURL(url);
          console.log("Excel summary cleanup v4 completed");
        }, 5000);
      }, 100);

      toast({
        title: t('operator.excelSaved') + " (v4)",
        description: fileName,
      });
    } catch (error: any) {
      console.error("Excel summary export error:", error);
      toast({
        title: t('common.error'),
        description: error.message || "Failed to export Excel",
        variant: "destructive",
      });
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
          t('operator.menu'),
          t('common.status')
        ],
        ...detailedData.data.map(row => [
          row.id,
          row.organization,
          row.location,
          row.employeeId,
          row.employeeName,
          getMealTypeLabel(row.mealType),
          row.menuLanguage === 'turkish' ? 'TR' : row.menuLanguage === 'russian' ? 'RU' : '-',
          row.status === 'picked_up' ? t('operator.statusIssued') : t('operator.statusConfirmed'),
        ]),
      ];

      console.log("Excel data prepared, count:", ws_data.length);
      const ws = XLSX.utils.aoa_to_sheet(ws_data);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, t('operator.detailedReport'));

      // Сохранение файла через ручной метод v4
      const fileName = `detailed_report_${startDate}_${endDate}.xlsx`;
      console.log("Generating Excel buffer for detailed report...");
      const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
      const blob = new Blob([wbout], { type: 'application/octet-stream' });
      const url = window.URL.createObjectURL(blob);

      console.log("Saving detailed report (v4):", fileName);

      const downloadLink = document.createElement('a');
      downloadLink.style.display = 'none';
      document.body.appendChild(downloadLink);

      downloadLink.href = url;
      downloadLink.setAttribute('download', fileName);
      downloadLink.download = fileName;

      // Небольшая задержка перед кликом для надежности
      setTimeout(() => {
        downloadLink.click();

        setTimeout(() => {
          document.body.removeChild(downloadLink);
          window.URL.revokeObjectURL(url);
          console.log("Excel detailed cleanup v4 completed");
        }, 5000);
      }, 100);

      toast({
        title: t('operator.excelSaved') + " (v4)",
        description: fileName,
      });
    } catch (error: any) {
      console.error("Excel detailed export error:", error);
      toast({
        title: t('common.error'),
        description: error.message || "Failed to export Excel",
        variant: "destructive",
      });
    } finally {
      setIsExportingExcel(false);
    }
  };

  const handleExportOrganizations = async () => {
    if (!organizationData) return;

    setIsExportingExcel(true);
    try {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet(t('operator.organizationReport'));

      let currentRow = 1;

      // Title with dates
      const titleRow = worksheet.getRow(currentRow);
      titleRow.getCell(1).value = `${t('operator.reportPeriod')}: ${format(new Date(organizationData.startDate), 'd MMMM yyyy', { locale: getDateLocale() })} - ${format(new Date(organizationData.endDate), 'd MMMM yyyy', { locale: getDateLocale() })}`;
      titleRow.getCell(1).font = { bold: true, size: 14 };
      currentRow += 2;

      // Table headers
      const headerRow = worksheet.getRow(currentRow);
      const headers = [
        t('operator.organizationName'),
        t('operator.breakfastRu'),
        t('operator.breakfastTr'),
        t('operator.lunchRu'),
        t('operator.lunchTr'),
        t('operator.dinnerRu'),
        t('operator.dinnerTr'),
        t('operator.nightRu'),
        t('operator.nightTr'),
        t('operator.totalRussian'),
        t('operator.totalTurkish'),
        t('operator.total')
      ];

      headers.forEach((header, idx) => {
        const cell = headerRow.getCell(idx + 1);
        cell.value = header;
        cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFDC2626' }
        };
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' }
        };
      });
      headerRow.height = 25;
      currentRow++;

      // Data rows
      organizationData.organizations.forEach(org => {
        const dataRow = worksheet.getRow(currentRow);
        const values = [
          org.name,
          org.breakfastRussian,
          org.breakfastTurkish,
          org.lunchRussian,
          org.lunchTurkish,
          org.dinnerRussian,
          org.dinnerTurkish,
          org.nightRussian,
          org.nightTurkish,
          org.totalRussian,
          org.totalTurkish,
          org.total
        ];

        values.forEach((value, idx) => {
          const cell = dataRow.getCell(idx + 1);
          cell.value = value;
          if (idx > 0) {
            cell.alignment = { horizontal: 'center' };
          }
          cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
          };
        });
        currentRow++;
      });

      // Grand total row
      const totalRow = worksheet.getRow(currentRow);
      const totalValues = [
        t('operator.grandTotal'),
        organizationData.grandTotal.breakfastRussian,
        organizationData.grandTotal.breakfastTurkish,
        organizationData.grandTotal.lunchRussian,
        organizationData.grandTotal.lunchTurkish,
        organizationData.grandTotal.dinnerRussian,
        organizationData.grandTotal.dinnerTurkish,
        organizationData.grandTotal.nightRussian,
        organizationData.grandTotal.nightTurkish,
        organizationData.grandTotal.totalRussian,
        organizationData.grandTotal.totalTurkish,
        organizationData.grandTotal.total
      ];

      totalValues.forEach((value, idx) => {
        const cell = totalRow.getCell(idx + 1);
        cell.value = value;
        cell.font = { bold: true, size: 12 };
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFFCD34D' }
        };
        if (idx > 0) {
          cell.alignment = { horizontal: 'center' };
        }
        cell.border = {
          top: { style: 'medium' },
          left: { style: 'medium' },
          bottom: { style: 'medium' },
          right: { style: 'medium' }
        };
      });

      // Set column widths
      worksheet.columns = [
        { width: 35 },
        { width: 13 },
        { width: 13 },
        { width: 13 },
        { width: 13 },
        { width: 13 },
        { width: 13 },
        { width: 13 },
        { width: 13 },
        { width: 13 },
        { width: 13 },
        { width: 18 }
      ];

      // Generate and download file using robust v3 method
      console.log("Generating ExcelJS buffer and downloading manually (v3)...");
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/octet-stream' });
      const url = window.URL.createObjectURL(blob);
      const fileName = `organization_report_${startDate}_${endDate}.xlsx`;

      const downloadLink = document.createElement('a');
      downloadLink.style.display = 'none';
      document.body.appendChild(downloadLink);

      downloadLink.href = url;
      downloadLink.setAttribute('download', fileName);
      downloadLink.download = fileName;

      setTimeout(() => {
        downloadLink.click();

        setTimeout(() => {
          document.body.removeChild(downloadLink);
          window.URL.revokeObjectURL(url);
        }, 5000);
      }, 100);

      toast({
        title: t('operator.excelSaved') + " (v4)",
        description: fileName,
      });
    } catch (error: any) {
      console.error("Excel organization export error:", error);
      toast({
        title: t('common.error'),
        description: error.message || "Failed to export Excel",
        variant: "destructive",
      });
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

        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "summary" | "detailed" | "organizations")}>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <TabsList className="grid w-full sm:w-auto grid-cols-3">
              <TabsTrigger value="summary" data-testid="tab-summary-report">
                <FileText className="w-4 h-4 mr-2" />
                {t('operator.summaryReport')}
              </TabsTrigger>
              <TabsTrigger value="detailed" data-testid="tab-detailed-report">
                <Calendar className="w-4 h-4 mr-2" />
                {t('operator.detailedReport')}
              </TabsTrigger>
              <TabsTrigger value="organizations" data-testid="tab-organizations-report">
                <FileText className="w-4 h-4 mr-2" />
                {t('operator.organizationReport')}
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

            {activeTab === "organizations" && organizationData && (
              <Button
                onClick={handleExportOrganizations}
                variant="outline"
                size="sm"
                data-testid="button-export-organizations"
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
                  <div className="border border-gray-200 rounded-lg overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full table-fixed">
                        <colgroup>
                          <col style={{ width: '200px' }} />
                          <col style={{ width: '80px' }} />
                          <col style={{ width: '80px' }} />
                          <col style={{ width: '80px' }} />
                          <col style={{ width: '80px' }} />
                          <col style={{ width: '80px' }} />
                          <col style={{ width: '80px' }} />
                          <col style={{ width: '80px' }} />
                          <col style={{ width: '80px' }} />
                          <col style={{ width: '80px' }} />
                          <col style={{ width: '100px' }} />
                          <col style={{ width: '100px' }} />
                        </colgroup>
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
                            <th className="text-center py-3 px-4 text-sm font-medium text-gray-700">{t('operator.nightRu')}</th>
                            <th className="text-center py-3 px-4 text-sm font-medium text-gray-700">{t('operator.nightTr')}</th>
                            <th className="text-center py-3 px-4 text-sm font-medium text-gray-700">{t('operator.totalRussian')}</th>
                            <th className="text-center py-3 px-4 text-sm font-medium text-gray-700">{t('operator.totalTurkish')}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {summaryData.locations.map((location, locationIdx) => (
                            <>
                              {/* Location Header Row */}
                              <tr key={`location-header-${location.id}`} className="bg-red-50 border-t-2 border-red-200">
                                <td colSpan={12} className="py-3 px-6">
                                  <div className="flex items-center gap-3">
                                    <MapPin className="w-5 h-5 text-red-600" />
                                    <h3 className="text-base font-semibold text-gray-900">{location.name}</h3>
                                  </div>
                                </td>
                              </tr>
                              {/* Pickup Locations */}
                              {location.pickupLocations.map((pickupLoc, idx) => (
                                <tr key={`${location.id}-${idx}`} className="border-b border-gray-100 hover:bg-gray-50">
                                  <td className="py-3 px-6 text-sm text-gray-900">{pickupLoc.name}</td>
                                  <td className="py-3 px-4 text-sm text-center font-medium text-gray-900">{pickupLoc.total}</td>
                                  <td className="py-3 px-4 text-sm text-center text-gray-600">{pickupLoc.lunchRussian ?? 0}</td>
                                  <td className="py-3 px-4 text-sm text-center text-gray-600">{pickupLoc.lunchTurkish ?? 0}</td>
                                  <td className="py-3 px-4 text-sm text-center text-gray-600">{pickupLoc.dinnerRussian ?? 0}</td>
                                  <td className="py-3 px-4 text-sm text-center text-gray-600">{pickupLoc.dinnerTurkish ?? 0}</td>
                                  <td className="py-3 px-4 text-sm text-center text-gray-600">{pickupLoc.breakfastRussian ?? 0}</td>
                                  <td className="py-3 px-4 text-sm text-center text-gray-600">{pickupLoc.breakfastTurkish ?? 0}</td>
                                  <td className="py-3 px-4 text-sm text-center text-gray-600">{pickupLoc.nightRussian ?? 0}</td>
                                  <td className="py-3 px-4 text-sm text-center text-gray-600">{pickupLoc.nightTurkish ?? 0}</td>
                                  <td className="py-3 px-4 text-sm text-center font-medium text-gray-900">{pickupLoc.totalRussian ?? 0}</td>
                                  <td className="py-3 px-4 text-sm text-center font-medium text-gray-900">{pickupLoc.totalTurkish ?? 0}</td>
                                </tr>
                              ))}
                              {/* Subtotal Row */}
                              <tr key={`subtotal-${location.id}`} className="bg-red-50 border-t-2 border-red-200 font-semibold">
                                <td className="py-3 px-6 text-sm text-gray-900">{t('operator.subtotalFor')} {location.name}</td>
                                <td className="py-3 px-4 text-sm text-center text-gray-900">{location.subtotal.total}</td>
                                <td className="py-3 px-4 text-sm text-center text-gray-900">{location.subtotal.lunchRussian ?? 0}</td>
                                <td className="py-3 px-4 text-sm text-center text-gray-900">{location.subtotal.lunchTurkish ?? 0}</td>
                                <td className="py-3 px-4 text-sm text-center text-gray-900">{location.subtotal.dinnerRussian ?? 0}</td>
                                <td className="py-3 px-4 text-sm text-center text-gray-900">{location.subtotal.dinnerTurkish ?? 0}</td>
                                <td className="py-3 px-4 text-sm text-center text-gray-900">{location.subtotal.breakfastRussian ?? 0}</td>
                                <td className="py-3 px-4 text-sm text-center text-gray-900">{location.subtotal.breakfastTurkish ?? 0}</td>
                                <td className="py-3 px-4 text-sm text-center text-gray-900">{location.subtotal.nightRussian ?? 0}</td>
                                <td className="py-3 px-4 text-sm text-center text-gray-900">{location.subtotal.nightTurkish ?? 0}</td>
                                <td className="py-3 px-4 text-sm text-center text-gray-900">{location.subtotal.totalRussian ?? 0}</td>
                                <td className="py-3 px-4 text-sm text-center text-gray-900">{location.subtotal.totalTurkish ?? 0}</td>
                              </tr>
                            </>
                          ))}
                          {/* Grand Total Row */}
                          <tr className="bg-red-100 border-t-4 border-red-300">
                            <td className="py-4 px-6 text-base font-bold text-gray-900">{t('operator.grandTotal')}</td>
                            <td className="py-4 px-4 text-base font-bold text-center text-gray-900">{summaryData.grandTotal.total}</td>
                            <td className="py-4 px-4 text-base font-bold text-center text-gray-900">{summaryData.grandTotal.lunchRussian ?? 0}</td>
                            <td className="py-4 px-4 text-base font-bold text-center text-gray-900">{summaryData.grandTotal.lunchTurkish ?? 0}</td>
                            <td className="py-4 px-4 text-base font-bold text-center text-gray-900">{summaryData.grandTotal.dinnerRussian ?? 0}</td>
                            <td className="py-4 px-4 text-base font-bold text-center text-gray-900">{summaryData.grandTotal.dinnerTurkish ?? 0}</td>
                            <td className="py-4 px-4 text-base font-bold text-center text-gray-900">{summaryData.grandTotal.breakfastRussian ?? 0}</td>
                            <td className="py-4 px-4 text-base font-bold text-center text-gray-900">{summaryData.grandTotal.breakfastTurkish ?? 0}</td>
                            <td className="py-4 px-4 text-base font-bold text-center text-gray-900">{summaryData.grandTotal.nightRussian ?? 0}</td>
                            <td className="py-4 px-4 text-base font-bold text-center text-gray-900">{summaryData.grandTotal.nightTurkish ?? 0}</td>
                            <td className="py-4 px-4 text-base font-bold text-center text-gray-900">{summaryData.grandTotal.totalRussian ?? 0}</td>
                            <td className="py-4 px-4 text-base font-bold text-center text-gray-900">{summaryData.grandTotal.totalTurkish ?? 0}</td>
                          </tr>
                        </tbody>
                      </table>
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
                          <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">{t('operator.menu')}</th>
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
                              {row.menuLanguage === 'turkish' ? 'TR' : row.menuLanguage === 'russian' ? 'RU' : '-'}
                            </td>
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

          <TabsContent value="organizations" className="mt-0">
            {organizationMutation.isPending ? (
              <div className="space-y-3">
                {[...Array(3)].map((_, i) => (
                  <Skeleton key={i} className="h-32 w-full" />
                ))}
              </div>
            ) : organizationData ? (
              <>
                {/* Report Meta Info */}
                <div className="bg-gray-50 rounded-lg p-4 mb-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <p className="text-xs text-gray-500">{t('operator.period')}</p>
                      <p className="text-sm font-medium text-gray-900">
                        {format(new Date(organizationData.meta.period.startDate), 'd MMMM yyyy', { locale: getDateLocale() })} - {format(new Date(organizationData.meta.period.endDate), 'd MMMM yyyy', { locale: getDateLocale() })}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">{t('operator.totalOrders')}</p>
                      <p className="text-sm font-medium text-gray-900">{organizationData.grandTotal.total}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">{t('operator.organizationsCount')}</p>
                      <p className="text-sm font-medium text-gray-900">{organizationData.organizations.length}</p>
                    </div>
                  </div>
                </div>

                {organizationData.organizations.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-gray-500">{t('operator.noOrdersThisPeriod')}</p>
                  </div>
                ) : (
                  <>
                    <div className="overflow-x-auto">
                      <table className="w-full border border-gray-200 rounded-lg">
                        <thead>
                          <tr className="bg-gray-50 border-b border-gray-200">
                            <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">{t('operator.organizationName')}</th>
                            <th className="text-center py-3 px-4 text-sm font-medium text-gray-700">{t('operator.breakfastRu')}</th>
                            <th className="text-center py-3 px-4 text-sm font-medium text-gray-700">{t('operator.breakfastTr')}</th>
                            <th className="text-center py-3 px-4 text-sm font-medium text-gray-700">{t('operator.lunchRu')}</th>
                            <th className="text-center py-3 px-4 text-sm font-medium text-gray-700">{t('operator.lunchTr')}</th>
                            <th className="text-center py-3 px-4 text-sm font-medium text-gray-700">{t('operator.dinnerRu')}</th>
                            <th className="text-center py-3 px-4 text-sm font-medium text-gray-700">{t('operator.dinnerTr')}</th>
                            <th className="text-center py-3 px-4 text-sm font-medium text-gray-700">{t('operator.nightRu')}</th>
                            <th className="text-center py-3 px-4 text-sm font-medium text-gray-700">{t('operator.nightTr')}</th>
                            <th className="text-center py-3 px-4 text-sm font-medium text-gray-700">{t('operator.totalRussian')}</th>
                            <th className="text-center py-3 px-4 text-sm font-medium text-gray-700">{t('operator.totalTurkish')}</th>
                            <th className="text-center py-3 px-4 text-sm font-medium text-gray-700">{t('operator.total')}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {organizationData.organizations.map((org) => (
                            <tr key={org.id} className="border-b border-gray-100 hover:bg-gray-50">
                              <td className="py-3 px-4 text-sm text-gray-900">{org.name}</td>
                              <td className="py-3 px-4 text-sm text-gray-900 text-center">{org.breakfastRussian}</td>
                              <td className="py-3 px-4 text-sm text-gray-900 text-center">{org.breakfastTurkish}</td>
                              <td className="py-3 px-4 text-sm text-gray-900 text-center">{org.lunchRussian}</td>
                              <td className="py-3 px-4 text-sm text-gray-900 text-center">{org.lunchTurkish}</td>
                              <td className="py-3 px-4 text-sm text-gray-900 text-center">{org.dinnerRussian}</td>
                              <td className="py-3 px-4 text-sm text-gray-900 text-center">{org.dinnerTurkish}</td>
                              <td className="py-3 px-4 text-sm text-gray-900 text-center">{org.nightRussian}</td>
                              <td className="py-3 px-4 text-sm text-gray-900 text-center">{org.nightTurkish}</td>
                              <td className="py-3 px-4 text-sm font-medium text-gray-900 text-center">{org.totalRussian}</td>
                              <td className="py-3 px-4 text-sm font-medium text-gray-900 text-center">{org.totalTurkish}</td>
                              <td className="py-3 px-4 text-sm font-medium text-gray-900 text-center">{org.total}</td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr className="bg-yellow-50 border-t-2 border-yellow-200">
                            <td className="py-3 px-4 text-sm font-bold text-gray-900">{t('operator.grandTotal')}</td>
                            <td className="py-3 px-4 text-sm font-bold text-gray-900 text-center">{organizationData.grandTotal.breakfastRussian}</td>
                            <td className="py-3 px-4 text-sm font-bold text-gray-900 text-center">{organizationData.grandTotal.breakfastTurkish}</td>
                            <td className="py-3 px-4 text-sm font-bold text-gray-900 text-center">{organizationData.grandTotal.lunchRussian}</td>
                            <td className="py-3 px-4 text-sm font-bold text-gray-900 text-center">{organizationData.grandTotal.lunchTurkish}</td>
                            <td className="py-3 px-4 text-sm font-bold text-gray-900 text-center">{organizationData.grandTotal.dinnerRussian}</td>
                            <td className="py-3 px-4 text-sm font-bold text-gray-900 text-center">{organizationData.grandTotal.dinnerTurkish}</td>
                            <td className="py-3 px-4 text-sm font-bold text-gray-900 text-center">{organizationData.grandTotal.nightRussian}</td>
                            <td className="py-3 px-4 text-sm font-bold text-gray-900 text-center">{organizationData.grandTotal.nightTurkish}</td>
                            <td className="py-3 px-4 text-sm font-bold text-gray-900 text-center">{organizationData.grandTotal.totalRussian}</td>
                            <td className="py-3 px-4 text-sm font-bold text-gray-900 text-center">{organizationData.grandTotal.totalTurkish}</td>
                            <td className="py-3 px-4 text-sm font-bold text-gray-900 text-center">{organizationData.grandTotal.total}</td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </>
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
