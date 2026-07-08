import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Download, LogOut, ChevronDown, X, FileText } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useQuery, useMutation } from "@tanstack/react-query";
import type { Organization } from "@shared/schema";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import ExcelJS from "exceljs";
import { useLanguage } from '@/context/LanguageContext';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const reportSchema = z.object({
  startDate: z.string().min(1, "Select start date"),
  endDate: z.string().min(1, "Select end date"),
  organizationIds: z.array(z.number()).optional(),
});

type ReportForm = z.infer<typeof reportSchema>;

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
  totalRussian?: number;
  totalTurkish?: number;
  total: number;
}

interface ReportResponse {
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
}

export const AccountantReports = (): JSX.Element => {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const { t } = useLanguage();
  const [selectedOrganizations, setSelectedOrganizations] = useState<number[]>([]);
  const [reportResult, setReportResult] = useState<ReportResponse | null>(null);

  const { data: organizations = [], isLoading: isLoadingOrganizations } = useQuery<Organization[]>({
    queryKey: ['/api/organizations'],
    enabled: user?.role === 'accountant',
  });

  const form = useForm<ReportForm>({
    resolver: zodResolver(reportSchema),
    defaultValues: {
      startDate: "",
      endDate: "",
      organizationIds: [],
    },
  });

  // Filter organizations based on user permissions
  const availableOrganizations = useMemo(() => {
    if (user?.role !== 'accountant') {
      return organizations;
    }
    // For accountant, show only allowed organizations
    if (user.allowedOrganizationIds && user.allowedOrganizationIds.length > 0) {
      return organizations.filter(org =>
        user.allowedOrganizationIds!.includes(org.id)
      );
    }
    return organizations;
  }, [user, organizations]);

  const handleOrganizationToggle = (orgId: number) => {
    const newSelection = selectedOrganizations.includes(orgId)
      ? selectedOrganizations.filter(id => id !== orgId)
      : [...selectedOrganizations, orgId];

    setSelectedOrganizations(newSelection);
    form.setValue('organizationIds', newSelection);
  };

  const getSelectedOrganizationNames = () => {
    if (selectedOrganizations.length === 0) return t('accountantReports.allOrganizations');
    if (selectedOrganizations.length === availableOrganizations.length) return t('accountantReports.allOrganizations');

    const names = selectedOrganizations
      .map(id => availableOrganizations.find(org => org.id === id)?.name)
      .filter(Boolean);

    if (names.length > 2) {
      return `${names.slice(0, 2).join(', ')} +${names.length - 2}`;
    }
    return names.join(', ');
  };

  const generateReportMutation = useMutation({
    mutationFn: async (data: ReportForm) => {
      const response = await apiRequest('/api/accountant/reports/organization-summary', 'POST', {
        startDate: data.startDate,
        endDate: data.endDate,
        organizationIds: data.organizationIds && data.organizationIds.length > 0
          ? data.organizationIds
          : undefined,
      });
      return response as ReportResponse;
    },
    onSuccess: (data) => {
      setReportResult(data);
      toast({
        title: t('accountantReports.reportGenerated'),
        description: `${t('accountantReports.totalOrders')}: ${data.totalOrders}`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: t('common.error'),
        description: error.message || t('accountantReports.reportError'),
        variant: "destructive",
      });
    },
  });

  const handleGenerateReport = () => {
    const formData = form.getValues();

    if (!formData.startDate || !formData.endDate) {
      toast({
        title: t('common.error'),
        description: t('accountantReports.selectPeriod'),
        variant: "destructive",
      });
      return;
    }

    generateReportMutation.mutate(formData);
  };

  const exportExcel = async () => {
    if (!reportResult) return;

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet(t('accountantReports.organizationSummary'));

    const startDate = new Date(reportResult.startDate).toLocaleDateString(t('common.locale'));
    const endDate = new Date(reportResult.endDate).toLocaleDateString(t('common.locale'));

    let currentRow = 1;

    // Title with dates
    const titleRow = worksheet.getRow(currentRow);
    titleRow.getCell(1).value = `${t('accountantReports.reportPeriod')}: ${startDate} - ${endDate}`;
    titleRow.getCell(1).font = { bold: true, size: 14 };
    currentRow += 2;

    // Table headers
    const headerRow = worksheet.getRow(currentRow);
    const headers = [
      t('accountantReports.organizationName'),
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
      t('accountantReports.total')
    ];

    headers.forEach((header, idx) => {
      const cell = headerRow.getCell(idx + 1);
      cell.value = header;
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF4472C4' }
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
    reportResult.organizations.forEach(org => {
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
        org.totalRussian || 0,
        org.totalTurkish || 0,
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
      t('accountantReports.grandTotal'),
      reportResult.grandTotal.breakfastRussian,
      reportResult.grandTotal.breakfastTurkish,
      reportResult.grandTotal.lunchRussian,
      reportResult.grandTotal.lunchTurkish,
      reportResult.grandTotal.dinnerRussian,
      reportResult.grandTotal.dinnerTurkish,
      reportResult.grandTotal.nightRussian,
      reportResult.grandTotal.nightTurkish,
      reportResult.grandTotal.totalRussian,
      reportResult.grandTotal.totalTurkish,
      reportResult.grandTotal.total
    ];

    totalValues.forEach((value, idx) => {
      const cell = totalRow.getCell(idx + 1);
      cell.value = value;
      cell.font = { bold: true, size: 12 };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFFFD966' }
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
      { width: 15 },
      { width: 15 },
      { width: 15 },
      { width: 15 },
      { width: 15 },
      { width: 15 },
      { width: 15 },
      { width: 15 },
      { width: 15 },
      { width: 15 },
      { width: 15 }
    ];

    try {
      console.log("Starting ExcelJS export for accountant report...");
      // Generate and download file
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/octet-stream' });
      const url = window.URL.createObjectURL(blob);
      const fileName = `accountant_report_${startDate.replace(/\./g, '-')}_${endDate.replace(/\./g, '-')}.xlsx`;
      console.log("Saving accountant report (v4):", fileName);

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
        title: t('accountantReports.excelSaved') + " (v4)",
        description: fileName,
      });
      console.log("Accountant Excel export completed successfully");
    } catch (error: any) {
      console.error("Accountant Excel export error:", error);
      toast({
        title: t('common.error'),
        description: error.message || t('accountantReports.reportError'),
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <FileText className="w-6 h-6 text-red-600" />
              <h1 className="text-xl font-bold text-gray-900">
                {t('accountantReports.title')}
              </h1>
            </div>

            <div className="flex items-center space-x-2">
              <LanguageSwitcher />
              <Button
                onClick={logout}
                variant="outline"
                size="sm"
                className="flex items-center space-x-2"
                data-testid="button-logout"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">{t('common.logout')}</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <p className="text-sm text-gray-600">
            {t('accountantReports.description')}
          </p>
        </div>

        {/* Report Parameters */}
        <Card className="border border-gray-200 mb-6">
          <CardContent className="p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-6">
              {t('accountantReports.reportParameters')}
            </h2>

            <form className="space-y-6">
              {/* Date Range */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="startDate" className="text-sm font-medium text-gray-700">
                    {t('accountantReports.startDate')}
                  </Label>
                  <Input
                    id="startDate"
                    type="date"
                    className="w-full"
                    {...form.register('startDate')}
                    data-testid="input-start-date"
                  />
                  {form.formState.errors.startDate && (
                    <p className="text-sm text-red-600">{form.formState.errors.startDate.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="endDate" className="text-sm font-medium text-gray-700">
                    {t('accountantReports.endDate')}
                  </Label>
                  <Input
                    id="endDate"
                    type="date"
                    className="w-full"
                    {...form.register('endDate')}
                    data-testid="input-end-date"
                  />
                  {form.formState.errors.endDate && (
                    <p className="text-sm text-red-600">{form.formState.errors.endDate.message}</p>
                  )}
                </div>
              </div>

              {/* Organizations Filter */}
              <div className="space-y-2">
                <Label className="text-sm font-medium text-gray-700">
                  {t('accountantReports.organizations')}
                </Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className="w-full justify-between"
                      data-testid="button-select-organizations"
                      disabled={isLoadingOrganizations}
                    >
                      <span className="truncate">{getSelectedOrganizationNames()}</span>
                      <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-full p-0" align="start">
                    <div className="max-h-64 overflow-y-auto p-4 space-y-2">
                      {availableOrganizations.length === 0 ? (
                        <p className="text-sm text-gray-500 text-center py-2">
                          {t('accountantReports.noOrganizations')}
                        </p>
                      ) : (
                        <>
                          {selectedOrganizations.length > 0 && (
                            <div className="pb-2 mb-2 border-b">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setSelectedOrganizations([]);
                                  form.setValue('organizationIds', []);
                                }}
                                className="w-full justify-start text-sm"
                                data-testid="button-clear-organizations"
                              >
                                <X className="w-4 h-4 mr-2" />
                                {t('common.clearSelection')}
                              </Button>
                            </div>
                          )}
                          {availableOrganizations.map((org) => (
                            <div key={org.id} className="flex items-center space-x-2">
                              <Checkbox
                                id={`org-${org.id}`}
                                checked={selectedOrganizations.includes(org.id)}
                                onCheckedChange={() => handleOrganizationToggle(org.id)}
                                data-testid={`checkbox-organization-${org.id}`}
                              />
                              <label
                                htmlFor={`org-${org.id}`}
                                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer flex-1"
                              >
                                {org.name} ({org.code})
                              </label>
                            </div>
                          ))}
                        </>
                      )}
                    </div>
                  </PopoverContent>
                </Popover>
              </div>

              {/* Generate Button */}
              <div className="flex flex-col sm:flex-row gap-3">
                <Button
                  type="button"
                  onClick={handleGenerateReport}
                  disabled={generateReportMutation.isPending}
                  className="bg-red-600 hover:bg-red-700 text-white"
                  data-testid="button-generate-report"
                >
                  {generateReportMutation.isPending ? (
                    t('accountantReports.generating')
                  ) : (
                    t('accountantReports.generateReport')
                  )}
                </Button>

                {reportResult && (
                  <Button
                    type="button"
                    onClick={exportExcel}
                    variant="outline"
                    className="flex items-center space-x-2"
                    data-testid="button-export-excel"
                  >
                    <Download className="w-4 h-4" />
                    <span>{t('accountantReports.exportExcel')}</span>
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Report Results */}
        {reportResult && (
          <Card className="border border-gray-200">
            <CardContent className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold text-gray-900">
                  {t('accountantReports.reportResults')}
                </h2>
                <p className="text-sm text-gray-600">
                  {new Date(reportResult.startDate).toLocaleDateString(t('common.locale'))} - {new Date(reportResult.endDate).toLocaleDateString(t('common.locale'))}
                </p>
              </div>

              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('accountantReports.organizationName')}</TableHead>
                      <TableHead className="text-center">{t('operator.breakfastRu')}</TableHead>
                      <TableHead className="text-center">{t('operator.breakfastTr')}</TableHead>
                      <TableHead className="text-center">{t('operator.lunchRu')}</TableHead>
                      <TableHead className="text-center">{t('operator.lunchTr')}</TableHead>
                      <TableHead className="text-center">{t('operator.dinnerRu')}</TableHead>
                      <TableHead className="text-center">{t('operator.dinnerTr')}</TableHead>
                      <TableHead className="text-center">{t('operator.nightRu')}</TableHead>
                      <TableHead className="text-center">{t('operator.nightTr')}</TableHead>
                      <TableHead className="text-center">{t('operator.totalRussian')}</TableHead>
                      <TableHead className="text-center">{t('operator.totalTurkish')}</TableHead>
                      <TableHead className="text-center">{t('accountantReports.total')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {reportResult.organizations.map((org, index) => (
                      <TableRow key={org.id} data-testid={`row-organization-${index}`}>
                        <TableCell className="font-medium">{org.name}</TableCell>
                        <TableCell className="text-center">{org.breakfastRussian}</TableCell>
                        <TableCell className="text-center">{org.breakfastTurkish}</TableCell>
                        <TableCell className="text-center">{org.lunchRussian}</TableCell>
                        <TableCell className="text-center">{org.lunchTurkish}</TableCell>
                        <TableCell className="text-center">{org.dinnerRussian}</TableCell>
                        <TableCell className="text-center">{org.dinnerTurkish}</TableCell>
                        <TableCell className="text-center">{org.nightRussian}</TableCell>
                        <TableCell className="text-center">{org.nightTurkish}</TableCell>
                        <TableCell className="text-center font-semibold">{org.totalRussian || 0}</TableCell>
                        <TableCell className="text-center font-semibold">{org.totalTurkish || 0}</TableCell>
                        <TableCell className="text-center font-semibold">{org.total}</TableCell>
                      </TableRow>
                    ))}
                    <TableRow className="bg-yellow-50 font-bold" data-testid="row-grand-total">
                      <TableCell className="font-bold">{t('accountantReports.grandTotal')}</TableCell>
                      <TableCell className="text-center">{reportResult.grandTotal.breakfastRussian}</TableCell>
                      <TableCell className="text-center">{reportResult.grandTotal.breakfastTurkish}</TableCell>
                      <TableCell className="text-center">{reportResult.grandTotal.lunchRussian}</TableCell>
                      <TableCell className="text-center">{reportResult.grandTotal.lunchTurkish}</TableCell>
                      <TableCell className="text-center">{reportResult.grandTotal.dinnerRussian}</TableCell>
                      <TableCell className="text-center">{reportResult.grandTotal.dinnerTurkish}</TableCell>
                      <TableCell className="text-center">{reportResult.grandTotal.nightRussian}</TableCell>
                      <TableCell className="text-center">{reportResult.grandTotal.nightTurkish}</TableCell>
                      <TableCell className="text-center font-bold text-lg">{reportResult.grandTotal.totalRussian}</TableCell>
                      <TableCell className="text-center font-bold text-lg">{reportResult.grandTotal.totalTurkish}</TableCell>
                      <TableCell className="text-center font-bold text-lg">{reportResult.grandTotal.total}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Loading State */}
        {generateReportMutation.isPending && (
          <Card className="border border-gray-200">
            <CardContent className="p-12">
              <div className="flex flex-col items-center justify-center space-y-4">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
                <p className="text-sm text-gray-600">{t('accountantReports.loadingReport')}</p>
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
};
