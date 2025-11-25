import React, { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ShoppingCart, Users, Building2, FileText, Download, Eye, LogOut, Lock, ChevronDown, X } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/context/AuthContext";
import { useQuery, useMutation } from "@tanstack/react-query";
import type { Organization, PickupLocation } from "@shared/schema";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import * as XLSX from "xlsx";
import ExcelJS from "exceljs";
import { useLanguage } from '@/context/LanguageContext';
import { SummaryReport } from "@/components/SummaryReport";

const reportSchema = z.object({
  startDate: z.string().min(1, "Выберите дату начала"),
  endDate: z.string().min(1, "Выберите дату окончания"),
  organizationIds: z.array(z.number()).optional(),
  pickupLocationIds: z.array(z.number()).optional(),
  mealTypes: z.array(z.string()).optional(),
  reportType: z.enum(["by_days", "by_organizations", "by_locations", "issued_orders"]),
});

type ReportForm = z.infer<typeof reportSchema>;

interface ReportData {
  id: number;
  organization: string;
  organizationCode: string;
  location: string;
  employeeId: string;
  employeeName: string;
  mealType: string;
  menuLanguage?: string;
  date: string;
  status: string;
  totalAmount: string;
  createdAt: Date;
  deliveryTime?: Date | null;
}

interface ReportMeta {
  generatedAt: string;
  period: { startDate: string; endDate: string };
  totalRecords: number;
  filters: {
    organizations: number[] | undefined;
    pickupLocationIds: number[] | undefined;
    reportType: string;
  };
}

interface ReportResponse {
  meta: ReportMeta;
  data: ReportData[];
}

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
  totalRussian?: number;
  totalTurkish?: number;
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
    totalRussian?: number;
    totalTurkish?: number;
  };
}

interface SummaryReportResponse {
  meta: {
    generatedAt: string;
    period: { startDate: string; endDate: string };
    totalOrders: number;
    filters: {
      organizations: number[] | undefined;
      locations: number[] | undefined;
      mealTypes: string[] | undefined;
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
    totalRussian?: number;
    totalTurkish?: number;
  };
}

export const AdminReports = (): JSX.Element => {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const { t } = useLanguage();
  const [location] = useLocation();
  const [selectedOrganizations, setSelectedOrganizations] = useState<number[]>([]);
  const [selectedPickupLocationIds, setSelectedPickupLocationIds] = useState<number[]>([]);
  const [selectedMealTypes, setSelectedMealTypes] = useState<string[]>([]);
  const [reportFormat, setReportFormat] = useState<'detailed' | 'summary'>(
    user?.role === 'supplier' ? (user.supplierReportFormat as 'detailed' | 'summary' || 'summary') : 'detailed'
  );
  const [reportResult, setReportResult] = useState<ReportResponse | null>(null);
  const [summaryReportResult, setSummaryReportResult] = useState<SummaryReportResponse | null>(null);

  const { data: organizations = [] } = useQuery({
    queryKey: ['/api/organizations'],
    enabled: user?.role === 'admin' || user?.role === 'supplier',
  });

  // Get all pickup locations
  const { data: allPickupLocations = [] } = useQuery<PickupLocation[]>({
    queryKey: ['/api/pickup-locations'],
    queryFn: async () => {
      const response = await fetch('/api/pickup-locations');
      if (!response.ok) throw new Error('Failed to fetch pickup locations');
      return response.json();
    },
    enabled: user?.role === 'admin' || user?.role === 'supplier',
  });

  const form = useForm<ReportForm>({
    resolver: zodResolver(reportSchema),
    defaultValues: {
      startDate: "",
      endDate: "",
      organizationIds: [],
      pickupLocationIds: [],
      mealTypes: [],
      reportType: "by_days",
    },
  });

  const currentPage = location.includes('/admin/users') ? 'users' :
                     location.includes('/admin/organizations') ? 'organizations' :
                     location.includes('/admin/reports') ? 'reports' : 'orders';

  const menuItems = [
    { id: 'orders', label: 'Заказы', icon: ShoppingCart, href: '/admin/orders' },
    { id: 'users', label: 'Пользователи', icon: Users, href: '/admin/users' },
    { id: 'organizations', label: 'Организации', icon: Building2, href: '/admin/organizations' },
    { id: 'reports', label: 'Отчеты', icon: FileText, href: '/admin/reports' },
  ];

  // Get all active pickup locations (global)
  const availablePickupLocations = useMemo(() => {
    return allPickupLocations.filter(loc => loc.active);
  }, [allPickupLocations]);

  // Определяем типы заказов до использования в useMemo
  const mealTypeOptions = [
    { value: 'breakfast', label: t('order.breakfast') },
    { value: 'lunch', label: t('order.lunch') },
    { value: 'dinner', label: t('order.dinner') },
    { value: 'night', label: t('order.nightShift') },
  ];

  // Фильтруем доступные опции на основе ограничений supplier
  const availableOrganizations = useMemo(() => {
    if (user?.role !== 'supplier') {
      return organizations;
    }
    // Для supplier показываем только разрешенные организации
    if (user.allowedOrganizationIds && user.allowedOrganizationIds.length > 0) {
      return (organizations as Organization[]).filter(org => 
        user.allowedOrganizationIds!.includes(org.id)
      );
    }
    return organizations;
  }, [user, organizations]);

  const availableLocations = useMemo(() => {
    if (user?.role !== 'supplier') {
      return availablePickupLocations;
    }
    // Для supplier показываем только разрешенные места выдачи
    if (user.allowedPickupLocationIds && user.allowedPickupLocationIds.length > 0) {
      return availablePickupLocations.filter(loc => 
        user.allowedPickupLocationIds!.includes(loc.id)
      );
    }
    return availablePickupLocations;
  }, [user, availablePickupLocations]);

  const availableMealTypes = useMemo(() => {
    if (user?.role !== 'supplier') {
      return mealTypeOptions;
    }
    // Для supplier показываем только разрешенные типы заказов
    if (user.allowedMealTypes && user.allowedMealTypes.length > 0) {
      return mealTypeOptions.filter(mt => 
        user.allowedMealTypes!.includes(mt.value)
      );
    }
    return mealTypeOptions;
  }, [user]);

  const handleOrganizationToggle = (orgId: number) => {
    const newSelection = selectedOrganizations.includes(orgId)
      ? selectedOrganizations.filter(id => id !== orgId)
      : [...selectedOrganizations, orgId];
    
    setSelectedOrganizations(newSelection);
    form.setValue('organizationIds', newSelection);
  };

  const handlePickupLocationToggle = (locationId: number) => {
    const newSelection = selectedPickupLocationIds.includes(locationId)
      ? selectedPickupLocationIds.filter(id => id !== locationId)
      : [...selectedPickupLocationIds, locationId];
    
    setSelectedPickupLocationIds(newSelection);
    form.setValue('pickupLocationIds', newSelection);
  };

  const handleMealTypeToggle = (mealType: string) => {
    const newSelection = selectedMealTypes.includes(mealType)
      ? selectedMealTypes.filter(type => type !== mealType)
      : [...selectedMealTypes, mealType];
    
    setSelectedMealTypes(newSelection);
    form.setValue('mealTypes', newSelection);
  };

  const getSelectedOrganizationNames = () => {
    if (selectedOrganizations.length === 0) return 'Все организации';
    if (selectedOrganizations.length === (availableOrganizations as Organization[]).length) return 'Все организации';
    
    const names = selectedOrganizations
      .map(id => (availableOrganizations as Organization[]).find(org => org.id === id)?.name)
      .filter(Boolean);
    
    if (names.length > 2) {
      return `${names.slice(0, 2).join(', ')} +${names.length - 2}`;
    }
    return names.join(', ');
  };

  const getSelectedLocationNames = () => {
    if (selectedPickupLocationIds.length === 0) return 'Все места выдачи';
    if (selectedPickupLocationIds.length === availableLocations.length) return 'Все места выдачи';
    
    const names = selectedPickupLocationIds
      .map(id => availableLocations.find(loc => loc.id === id)?.name)
      .filter(Boolean);
    
    if (names.length > 2) {
      return `${names.slice(0, 2).join(', ')} +${names.length - 2}`;
    }
    return names.join(', ');
  };

  const getSelectedMealTypeNames = () => {
    if (selectedMealTypes.length === 0) return 'Все типы заказов';
    if (selectedMealTypes.length === availableMealTypes.length) return 'Все типы заказов';
    
    const names = selectedMealTypes.map(value => {
      const option = availableMealTypes.find(opt => opt.value === value);
      return option?.label;
    }).filter(Boolean);
    
    if (names.length > 2) {
      return `${names.slice(0, 2).join(', ')} +${names.length - 2}`;
    }
    return names.join(', ');
  };

  const generateReportMutation = useMutation({
    mutationFn: async (data: ReportForm) => {
      const response = await apiRequest('/api/admin/reports/generate', 'POST', data);
      return response as ReportResponse;
    },
    onSuccess: (data) => {
      setReportResult(data);
      setSummaryReportResult(null); // Сбрасываем сводный отчет
      toast({
        title: "Отчет сформирован",
        description: `Найдено записей: ${data.meta.totalRecords}`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Ошибка",
        description: error.message || "Не удалось сформировать отчет",
        variant: "destructive",
      });
    },
  });

  const generateSummaryReportMutation = useMutation({
    mutationFn: async (data: { startDate: string; endDate: string; organizationIds?: number[]; locationIds?: number[]; mealTypes?: string[] }) => {
      const response = await apiRequest('/api/admin/reports/summary', 'POST', data);
      return response as SummaryReportResponse;
    },
    onSuccess: (data) => {
      setSummaryReportResult(data);
      setReportResult(null); // Сбрасываем детальный отчет
      toast({
        title: "Сводный отчет сформирован",
        description: `Всего заказов: ${data.grandTotal.total}`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Ошибка",
        description: error.message || "Не удалось сформировать сводный отчет",
        variant: "destructive",
      });
    },
  });

  const handleGenerateReport = () => {
    const formData = form.getValues();
    
    if (!formData.startDate || !formData.endDate) {
      toast({
        title: "Ошибка",
        description: "Укажите период для отчета",
        variant: "destructive",
      });
      return;
    }

    if (reportFormat === 'summary') {
      // Для сводного отчета используем другой endpoint
      generateSummaryReportMutation.mutate({
        startDate: formData.startDate,
        endDate: formData.endDate,
        organizationIds: selectedOrganizations.length > 0 ? selectedOrganizations : undefined,
        locationIds: selectedPickupLocationIds.length > 0 ? selectedPickupLocationIds : undefined,
        mealTypes: selectedMealTypes.length > 0 ? selectedMealTypes : undefined,
      });
    } else {
      // Для детального отчета используем обычный endpoint
      generateReportMutation.mutate(formData);
    }
  };

  const exportPDF = () => {
    if (!reportResult) return;

    // Создаем HTML таблицу для конвертации в PDF
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Отчет по заказам</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            padding: 20px;
          }
          h1 {
            color: #dc2626;
            margin-bottom: 10px;
          }
          .meta {
            margin-bottom: 20px;
            color: #666;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 20px;
          }
          th, td {
            border: 1px solid #ddd;
            padding: 8px;
            text-align: left;
            font-size: 12px;
          }
          th {
            background-color: #dc2626;
            color: white;
          }
          tr:nth-child(even) {
            background-color: #f9fafb;
          }
        </style>
      </head>
      <body>
        <h1>Отчет по заказам</h1>
        <div class="meta">
          <p>Период: ${new Date(reportResult.meta.period.startDate).toLocaleDateString('ru-RU')} - ${new Date(reportResult.meta.period.endDate).toLocaleDateString('ru-RU')}</p>
          <p>Всего записей: ${reportResult.meta.totalRecords}</p>
          <p>Сформирован: ${new Date(reportResult.meta.generatedAt).toLocaleString('ru-RU')}</p>
        </div>
        <table>
          <thead>
            <tr>
              <th>Организация</th>
              <th>Код</th>
              <th>Место выдачи</th>
              <th>Таб. №</th>
              <th>ФИО</th>
              <th>Тип питания</th>
              <th>Меню</th>
              <th>Дата</th>
              ${reportResult.meta.filters.reportType === 'issued_orders' ? '<th>Время выдачи</th>' : ''}
              <th>Статус</th>
              <th>Сумма</th>
              <th>Создан</th>
            </tr>
          </thead>
          <tbody>
            ${reportResult.data.map(item => `
              <tr>
                <td>${item.organization}</td>
                <td>${item.organizationCode}</td>
                <td>${item.location}</td>
                <td>${item.employeeId}</td>
                <td>${item.employeeName}</td>
                <td>${
                  item.mealType === 'breakfast' ? 'Завтрак' :
                  item.mealType === 'lunch' ? 'Обед' :
                  item.mealType === 'dinner' ? 'Ужин' : 'Ночной'
                }</td>
                <td>${item.menuLanguage === 'turkish' ? 'TR' : item.menuLanguage === 'russian' ? 'RU' : '-'}</td>
                <td>${new Date(item.date).toLocaleDateString('ru-RU')}</td>
                ${reportResult.meta.filters.reportType === 'issued_orders' ? 
                  `<td>${item.deliveryTime ? new Date(item.deliveryTime).toLocaleString('ru-RU', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  }) : '—'}</td>` : ''
                }
                <td>${item.status === 'confirmed' ? 'Подтвержден' : 'Выдан'}</td>
                <td>${item.totalAmount}</td>
                <td>${new Date(item.createdAt).toLocaleString('ru-RU')}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();

    // Даем время на загрузку, затем вызываем печать
    setTimeout(() => {
      printWindow.print();
    }, 250);

    toast({
      title: "PDF готов к сохранению",
      description: "Используйте диалог печати для сохранения в PDF",
    });
  };

  const exportExcel = () => {
    if (!reportResult) return;

    // Подготовка данных для Excel
    const excelData = reportResult.data.map(item => {
      const rowData: any = {
        'Организация': item.organization,
        'Код организации': item.organizationCode,
        'Место выдачи': item.location,
        'Табельный №': item.employeeId,
        'ФИО сотрудника': item.employeeName,
        'Тип питания': item.mealType === 'breakfast' ? 'Завтрак' :
                        item.mealType === 'lunch' ? 'Обед' :
                        item.mealType === 'dinner' ? 'Ужин' : 'Ночной',
        'Меню': item.menuLanguage === 'turkish' ? 'TR' : item.menuLanguage === 'russian' ? 'RU' : '-',
        'Дата': new Date(item.date).toLocaleDateString('ru-RU'),
      };
      
      // Добавляем время выдачи только для отчета по выдаче
      if (reportResult.meta.filters.reportType === 'issued_orders') {
        rowData['Время выдачи'] = item.deliveryTime 
          ? new Date(item.deliveryTime).toLocaleString('ru-RU', {
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            })
          : '—';
      }
      
      rowData['Статус'] = item.status === 'confirmed' ? 'Подтвержден' : 'Выдан';
      rowData['Сумма'] = item.totalAmount;
      rowData['Создан'] = new Date(item.createdAt).toLocaleString('ru-RU');
      
      return rowData;
    });

    // Создание листа Excel
    const ws = XLSX.utils.json_to_sheet(excelData);
    
    // Настройка ширины колонок (динамическая в зависимости от типа отчета)
    const columnWidths = reportResult.meta.filters.reportType === 'issued_orders' ? [
      { wch: 25 }, // Организация
      { wch: 15 }, // Код организации
      { wch: 20 }, // Место выдачи
      { wch: 15 }, // Табельный №
      { wch: 30 }, // ФИО сотрудника
      { wch: 15 }, // Тип питания
      { wch: 8 },  // Меню
      { wch: 12 }, // Дата
      { wch: 18 }, // Время выдачи
      { wch: 15 }, // Статус
      { wch: 10 }, // Сумма
      { wch: 18 }, // Создан
    ] : [
      { wch: 25 }, // Организация
      { wch: 15 }, // Код организации
      { wch: 20 }, // Место выдачи
      { wch: 15 }, // Табельный №
      { wch: 30 }, // ФИО сотрудника
      { wch: 15 }, // Тип питания
      { wch: 8 },  // Меню
      { wch: 12 }, // Дата
      { wch: 15 }, // Статус
      { wch: 10 }, // Сумма
      { wch: 18 }, // Создан
    ];
    ws['!cols'] = columnWidths;

    // Создание книги Excel
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Отчет');

    // Сохранение файла
    const fileName = `report_${new Date(reportResult.meta.period.startDate).toISOString().split('T')[0]}_${new Date(reportResult.meta.period.endDate).toISOString().split('T')[0]}.xlsx`;
    XLSX.writeFile(wb, fileName);

    toast({
      title: "Excel файл сохранен",
      description: fileName,
    });
  };

  const exportSummaryExcel = async () => {
    if (!summaryReportResult) return;

    // Создаем workbook с ExcelJS для полноценного форматирования
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Сводный отчет');

    const startDate = new Date(summaryReportResult.meta.period.startDate).toLocaleDateString('ru-RU');
    const endDate = new Date(summaryReportResult.meta.period.endDate).toLocaleDateString('ru-RU');

    let currentRow = 1;

    // Заголовок с датой
    const dateRow = worksheet.getRow(currentRow);
    dateRow.getCell(1).value = `${startDate} - ${endDate}`;
    dateRow.getCell(1).font = { bold: true, size: 12 };
    currentRow += 2; // Пропускаем строку

    // Заголовки колонок (двуязычные через "/")
    const headerRow = worksheet.getRow(currentRow);
    const headers = [
      'Местоположение / Точка выдачи / Konum / Teslimat Noktası',
      'Завтрак русский / Kahvaltı Rusça',
      'Завтрак турецкий / Kahvaltı Türkçe',
      'Обед русский / Öğle Yemeği Rusça',
      'Обед турецкий / Öğle Yemeği Türkçe',
      'Ужин русский / Akşam Yemeği Rusça',
      'Ужин турецкий / Akşam Yemeği Türkçe',
      'Ночной русский / Gece Rusça',
      'Ночной турецкий / Gece Türkçe',
      t('operator.totalRussian') + ' / ' + 'Toplam Rusça',
      t('operator.totalTurkish') + ' / ' + 'Toplam Türkçe',
      'Всего / Toplam'
    ];

    headers.forEach((header, idx) => {
      const cell = headerRow.getCell(idx + 1);
      cell.value = header;
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF808080' } // Серый фон
      };
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      cell.border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
      };
    });
    headerRow.height = 30;
    currentRow++;

    // Данные по каждому местоположению
    summaryReportResult.locations.forEach(location => {
      // Заголовок местоположения
      const locationHeaderRow = worksheet.getRow(currentRow);
      locationHeaderRow.getCell(1).value = location.name;
      locationHeaderRow.getCell(1).font = { bold: true };
      locationHeaderRow.getCell(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFE0E0E0' } // Светло-серый фон
      };
      currentRow++;

      // Данные по точкам выдачи
      location.pickupLocations.forEach(pickupLoc => {
        const dataRow = worksheet.getRow(currentRow);
        const totalRussian = (pickupLoc.totalRussian !== undefined) 
          ? pickupLoc.totalRussian 
          : pickupLoc.breakfastRussian + pickupLoc.lunchRussian + pickupLoc.dinnerRussian + pickupLoc.nightRussian;
        const totalTurkish = (pickupLoc.totalTurkish !== undefined) 
          ? pickupLoc.totalTurkish 
          : pickupLoc.breakfastTurkish + pickupLoc.lunchTurkish + pickupLoc.dinnerTurkish + pickupLoc.nightTurkish;
        
        const values = [
          `  ${pickupLoc.name}`,
          pickupLoc.breakfastRussian,
          pickupLoc.breakfastTurkish,
          pickupLoc.lunchRussian,
          pickupLoc.lunchTurkish,
          pickupLoc.dinnerRussian,
          pickupLoc.dinnerTurkish,
          pickupLoc.nightRussian,
          pickupLoc.nightTurkish,
          totalRussian,
          totalTurkish,
          pickupLoc.total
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

      // Итого по местоположению
      const subtotalRow = worksheet.getRow(currentRow);
      const subtotalTotalRussian = (location.subtotal.totalRussian !== undefined) 
        ? location.subtotal.totalRussian 
        : location.subtotal.breakfastRussian + location.subtotal.lunchRussian + location.subtotal.dinnerRussian + location.subtotal.nightRussian;
      const subtotalTotalTurkish = (location.subtotal.totalTurkish !== undefined) 
        ? location.subtotal.totalTurkish 
        : location.subtotal.breakfastTurkish + location.subtotal.lunchTurkish + location.subtotal.dinnerTurkish + location.subtotal.nightTurkish;
      
      const subtotalValues = [
        `Итого по ${location.name}`,
        location.subtotal.breakfastRussian,
        location.subtotal.breakfastTurkish,
        location.subtotal.lunchRussian,
        location.subtotal.lunchTurkish,
        location.subtotal.dinnerRussian,
        location.subtotal.dinnerTurkish,
        location.subtotal.nightRussian,
        location.subtotal.nightTurkish,
        subtotalTotalRussian,
        subtotalTotalTurkish,
        location.subtotal.total
      ];

      subtotalValues.forEach((value, idx) => {
        const cell = subtotalRow.getCell(idx + 1);
        cell.value = value;
        cell.font = { bold: true };
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFFFD966' } // Желтый фон
        };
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
      currentRow += 2; // Пустая строка
    });

    // Общий итог
    const grandTotalRow = worksheet.getRow(currentRow);
    const grandTotalTotalRussian = (summaryReportResult.grandTotal.totalRussian !== undefined) 
      ? summaryReportResult.grandTotal.totalRussian 
      : summaryReportResult.grandTotal.breakfastRussian + summaryReportResult.grandTotal.lunchRussian + summaryReportResult.grandTotal.dinnerRussian + summaryReportResult.grandTotal.nightRussian;
    const grandTotalTotalTurkish = (summaryReportResult.grandTotal.totalTurkish !== undefined) 
      ? summaryReportResult.grandTotal.totalTurkish 
      : summaryReportResult.grandTotal.breakfastTurkish + summaryReportResult.grandTotal.lunchTurkish + summaryReportResult.grandTotal.dinnerTurkish + summaryReportResult.grandTotal.nightTurkish;
    
    const grandTotalValues = [
      'ОБЩИЙ ИТОГ',
      summaryReportResult.grandTotal.breakfastRussian,
      summaryReportResult.grandTotal.breakfastTurkish,
      summaryReportResult.grandTotal.lunchRussian,
      summaryReportResult.grandTotal.lunchTurkish,
      summaryReportResult.grandTotal.dinnerRussian,
      summaryReportResult.grandTotal.dinnerTurkish,
      summaryReportResult.grandTotal.nightRussian,
      summaryReportResult.grandTotal.nightTurkish,
      grandTotalTotalRussian,
      grandTotalTotalTurkish,
      summaryReportResult.grandTotal.total
    ];

    grandTotalValues.forEach((value, idx) => {
      const cell = grandTotalRow.getCell(idx + 1);
      cell.value = value;
      cell.font = { bold: true, size: 12, color: { argb: 'FFFFFFFF' } };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF4472C4' } // Синий фон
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

    // Настройка ширины столбцов
    worksheet.columns = [
      { width: 45 },
      { width: 20 },
      { width: 20 },
      { width: 20 },
      { width: 20 },
      { width: 20 },
      { width: 20 },
      { width: 20 },
      { width: 20 },
      { width: 20 },
      { width: 20 },
      { width: 12 }
    ];

    // Генерация и скачивание файла
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const fileName = `summary_report_${startDate.replace(/\./g, '-')}_${endDate.replace(/\./g, '-')}.xlsx`;
    link.download = fileName;
    link.click();
    window.URL.revokeObjectURL(url);

    toast({
      title: "Excel файл сохранен",
      description: fileName,
    });
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row">
      {/* Sidebar - Desktop */}
      {user?.role === 'admin' && (
        <div className="hidden md:flex md:w-64 bg-white border-r border-gray-200 flex-col">
          <div className="p-4 lg:p-6">
            <h1 className="text-base lg:text-lg font-semibold text-gray-900">Управление</h1>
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
      )}

      {/* Content Wrapper */}
      <div className="flex-1 flex flex-col">
        {/* Mobile Navigation */}
        <div className="md:hidden bg-white border-b border-gray-200">
          <div className="flex items-center justify-between p-4">
            <h1 className="text-lg font-semibold text-gray-900">
              {user?.role === 'supplier' ? 'Отчеты' : 'Управление'}
            </h1>
            <Button variant="ghost" size="sm" onClick={logout} className="text-sm">
              <LogOut className="w-4 h-4 mr-1" />
              Выйти
            </Button>
          </div>
          {user?.role === 'admin' && (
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
          )}
        </div>

        {/* Main Content */}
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
              <span>Выйти</span>
            </Button>
          </div>

          <div className="mb-6 sm:mb-8">
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">
              Отчеты
            </h1>
            <p className="text-sm text-gray-600">
              Формирование и выгрузка отчетов по организациям и местам выдачи
            </p>
          </div>

          {/* Report Parameters */}
          <Card className="border border-gray-200 mb-6">
            <CardContent className="p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-6">Параметры отчета</h2>

              <form className="space-y-6">
                {/* Period */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="startDate" className="text-sm font-medium text-gray-700">
                      Дата начала
                    </Label>
                    <Input
                      id="startDate"
                      type="date"
                      className="w-full"
                      {...form.register("startDate")}
                      data-testid="input-start-date"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="endDate" className="text-sm font-medium text-gray-700">
                      Дата окончания
                    </Label>
                    <Input
                      id="endDate"
                      type="date"
                      className="w-full"
                      {...form.register("endDate")}
                      data-testid="input-end-date"
                    />
                  </div>
                </div>

                {/* Organizations Multi-Select */}
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-gray-700">
                    Организации
                  </Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-between text-left font-normal"
                        data-testid="button-select-organizations"
                      >
                        <span className="truncate">{getSelectedOrganizationNames()}</span>
                        <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[400px] p-4" align="start">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="font-medium text-sm">Выберите организации</h4>
                          {selectedOrganizations.length > 0 && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setSelectedOrganizations([]);
                                setSelectedPickupLocationIds([]);
                                form.setValue('organizationIds', []);
                                form.setValue('pickupLocationIds', []);
                              }}
                              className="h-auto p-1 text-xs"
                              data-testid="button-clear-organizations"
                            >
                              Очистить
                            </Button>
                          )}
                        </div>
                        <div className="max-h-[300px] overflow-y-auto space-y-2">
                          {(availableOrganizations as Organization[]).map((org) => (
                            <div
                              key={org.id}
                              className="flex items-center space-x-2 p-2 hover:bg-gray-50 rounded"
                            >
                              <Checkbox
                                id={`org-${org.id}`}
                                checked={selectedOrganizations.includes(org.id)}
                                onCheckedChange={() => handleOrganizationToggle(org.id)}
                                data-testid={`checkbox-org-${org.id}`}
                              />
                              <Label
                                htmlFor={`org-${org.id}`}
                                className="flex-1 cursor-pointer text-sm"
                              >
                                {org.name}
                              </Label>
                            </div>
                          ))}
                        </div>
                      </div>
                    </PopoverContent>
                  </Popover>
                  {selectedOrganizations.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {selectedOrganizations.map(orgId => {
                        const org = (availableOrganizations as Organization[]).find(o => o.id === orgId);
                        return org ? (
                          <div
                            key={orgId}
                            className="inline-flex items-center gap-1 px-2 py-1 bg-red-100 text-red-700 rounded-md text-xs"
                          >
                            <span>{org.name}</span>
                            <button
                              type="button"
                              onClick={() => handleOrganizationToggle(orgId)}
                              className="hover:bg-red-200 rounded-full p-0.5"
                              data-testid={`button-remove-org-${orgId}`}
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ) : null;
                      })}
                    </div>
                  )}
                </div>

                {/* Locations Multi-Select */}
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-gray-700">
                    Места выдачи
                  </Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-between text-left font-normal"
                        data-testid="button-select-locations"
                      >
                        <span className="truncate">{getSelectedLocationNames()}</span>
                        <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[400px] p-4" align="start">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="font-medium text-sm">Выберите места выдачи</h4>
                          {selectedPickupLocationIds.length > 0 && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setSelectedPickupLocationIds([]);
                                form.setValue('pickupLocationIds', []);
                              }}
                              className="h-auto p-1 text-xs"
                              data-testid="button-clear-locations"
                            >
                              Очистить
                            </Button>
                          )}
                        </div>
                        {availableLocations.length === 0 ? (
                          <p className="text-sm text-gray-500 text-center py-4">
                            Нет доступных мест выдачи
                          </p>
                        ) : (
                          <div className="max-h-[300px] overflow-y-auto space-y-2">
                            {availableLocations.map((loc) => (
                              <div
                                key={loc.id}
                                className="flex items-center space-x-2 p-2 hover:bg-gray-50 rounded"
                              >
                                <Checkbox
                                  id={`loc-${loc.id}`}
                                  checked={selectedPickupLocationIds.includes(loc.id)}
                                  onCheckedChange={() => handlePickupLocationToggle(loc.id)}
                                  data-testid={`checkbox-location-${loc.id}`}
                                />
                                <Label
                                  htmlFor={`loc-${loc.id}`}
                                  className="flex-1 cursor-pointer text-sm"
                                >
                                  {loc.name}
                                </Label>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </PopoverContent>
                  </Popover>
                  {selectedPickupLocationIds.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {selectedPickupLocationIds.map(locId => {
                        const loc = availableLocations.find(l => l.id === locId);
                        if (!loc) return null;
                        return (
                          <div
                            key={locId}
                            className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-700 rounded-md text-xs"
                          >
                            <span>{loc.name}</span>
                            <button
                              type="button"
                              onClick={() => handlePickupLocationToggle(locId)}
                              className="hover:bg-blue-200 rounded-full p-0.5"
                              data-testid={`button-remove-location-${locId}`}
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Meal Types Multi-Select */}
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-gray-700">
                    Тип заказа
                  </Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-between text-left font-normal"
                        data-testid="button-select-meal-types"
                      >
                        <span className="truncate">{getSelectedMealTypeNames()}</span>
                        <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[400px] p-4" align="start">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="font-medium text-sm">Выберите типы заказов</h4>
                          {selectedMealTypes.length > 0 && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setSelectedMealTypes([]);
                                form.setValue('mealTypes', []);
                              }}
                              className="h-auto p-1 text-xs"
                              data-testid="button-clear-meal-types"
                            >
                              Очистить
                            </Button>
                          )}
                        </div>
                        <div className="max-h-[300px] overflow-y-auto space-y-2">
                          {availableMealTypes.map((option) => (
                            <div
                              key={option.value}
                              className="flex items-center space-x-2 p-2 hover:bg-gray-50 rounded"
                            >
                              <Checkbox
                                id={`meal-${option.value}`}
                                checked={selectedMealTypes.includes(option.value)}
                                onCheckedChange={() => handleMealTypeToggle(option.value)}
                                data-testid={`checkbox-meal-${option.value}`}
                              />
                              <Label
                                htmlFor={`meal-${option.value}`}
                                className="flex-1 cursor-pointer text-sm"
                              >
                                {option.label}
                              </Label>
                            </div>
                          ))}
                        </div>
                      </div>
                    </PopoverContent>
                  </Popover>
                  {selectedMealTypes.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {selectedMealTypes.map(mealType => {
                        const option = availableMealTypes.find(opt => opt.value === mealType);
                        return option ? (
                          <div
                            key={mealType}
                            className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 text-green-700 rounded-md text-xs"
                          >
                            <span>{option.label}</span>
                            <button
                              type="button"
                              onClick={() => handleMealTypeToggle(mealType)}
                              className="hover:bg-green-200 rounded-full p-0.5"
                              data-testid={`button-remove-meal-${mealType}`}
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ) : null;
                      })}
                    </div>
                  )}
                </div>

                {/* Report Format - скрыто для поставщиков */}
                {user?.role !== 'supplier' && (
                  <div className="space-y-3">
                    <Label className="text-sm font-medium text-gray-700">Формат отчета</Label>
                    <RadioGroup value={reportFormat} onValueChange={(value: 'detailed' | 'summary') => setReportFormat(value)} className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-gray-50 cursor-pointer">
                        <RadioGroupItem value="detailed" id="detailed" />
                        <Label htmlFor="detailed" className="cursor-pointer flex-1">
                          <div className="font-medium text-sm">Детальный отчет</div>
                          <p className="text-xs text-gray-500">Подробный список всех заказов</p>
                        </Label>
                      </div>
                      <div className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-gray-50 cursor-pointer">
                        <RadioGroupItem value="summary" id="summary" />
                        <Label htmlFor="summary" className="cursor-pointer flex-1">
                          <div className="font-medium text-sm">Сводный отчет</div>
                          <p className="text-xs text-gray-500">Группировка по организациям и точкам выдачи</p>
                        </Label>
                      </div>
                    </RadioGroup>
                  </div>
                )}

                {/* Report Type - только для детального отчета */}
                {reportFormat === 'detailed' && (
                  <div className="space-y-3">
                    <Label className="text-sm font-medium text-gray-700">Тип отчета</Label>
                    <Controller
                      name="reportType"
                      control={form.control}
                      render={({ field }) => (
                        <RadioGroup value={field.value} onValueChange={field.onChange} className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-gray-50 cursor-pointer">
                          <RadioGroupItem value="by_days" id="by_days" />
                          <Label htmlFor="by_days" className="cursor-pointer flex-1">
                            <div className="font-medium text-sm">По дням</div>
                            <p className="text-xs text-gray-500">Детализация по датам</p>
                          </Label>
                        </div>
                        <div className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-gray-50 cursor-pointer">
                          <RadioGroupItem value="by_organizations" id="by_organizations" />
                          <Label htmlFor="by_organizations" className="cursor-pointer flex-1">
                            <div className="font-medium text-sm">По организациям</div>
                            <p className="text-xs text-gray-500">Группировка по компаниям</p>
                          </Label>
                        </div>
                        <div className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-gray-50 cursor-pointer">
                          <RadioGroupItem value="by_locations" id="by_locations" />
                          <Label htmlFor="by_locations" className="cursor-pointer flex-1">
                            <div className="font-medium text-sm">По местам</div>
                            <p className="text-xs text-gray-500">Группировка по местам выдачи</p>
                          </Label>
                        </div>
                        <div className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-gray-50 cursor-pointer">
                          <RadioGroupItem value="issued_orders" id="issued_orders" />
                          <Label htmlFor="issued_orders" className="cursor-pointer flex-1">
                            <div className="font-medium text-sm">Отчет по выдаче</div>
                            <p className="text-xs text-gray-500">Только выданные заказы с временем выдачи</p>
                          </Label>
                        </div>
                      </RadioGroup>
                    )}
                  />
                </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-wrap gap-3 pt-4 border-t">
                  <Button 
                    type="button"
                    onClick={handleGenerateReport}
                    disabled={generateReportMutation.isPending || generateSummaryReportMutation.isPending}
                    className="bg-red-600 hover:bg-red-700 text-white"
                    data-testid="button-generate-report"
                  >
                    <FileText className="w-4 h-4 mr-2" />
                    {(generateReportMutation.isPending || generateSummaryReportMutation.isPending) ? "Формируется..." : "Сформировать"}
                  </Button>
                  {reportFormat === 'detailed' && (
                    <>
                      <Button 
                        type="button"
                        onClick={exportPDF}
                        variant="outline"
                        disabled={!reportResult}
                        className="border-red-600 text-red-600 hover:bg-red-50 disabled:opacity-50"
                        data-testid="button-export-pdf"
                      >
                        <Download className="w-4 h-4 mr-2" />
                        Выгрузить PDF
                      </Button>
                      <Button 
                        type="button"
                        onClick={exportExcel}
                        variant="outline"
                        disabled={!reportResult}
                        className="border-green-600 text-green-600 hover:bg-green-50 disabled:opacity-50"
                        data-testid="button-export-excel"
                      >
                        <Download className="w-4 h-4 mr-2" />
                        Выгрузить Excel
                      </Button>
                    </>
                  )}
                  {reportFormat === 'summary' && (
                    <Button 
                      type="button"
                      onClick={exportSummaryExcel}
                      variant="outline"
                      disabled={!summaryReportResult}
                      className="border-green-600 text-green-600 hover:bg-green-50 disabled:opacity-50"
                      data-testid="button-export-summary-excel"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Выгрузить Excel
                    </Button>
                  )}
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Report Preview */}
          <Card className="border border-gray-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-semibold text-gray-900">Предварительный просмотр</h2>
                {reportResult && reportFormat === 'detailed' && (
                  <span className="text-sm text-gray-500">
                    Обновлено: {new Date(reportResult.meta.generatedAt).toLocaleString('ru-RU')}
                  </span>
                )}
                {summaryReportResult && reportFormat === 'summary' && (
                  <span className="text-sm text-gray-500">
                    Обновлено: {new Date(summaryReportResult.meta.generatedAt).toLocaleString('ru-RU')}
                  </span>
                )}
              </div>

              {reportFormat === 'detailed' && !reportResult ? (
                <div className="text-center py-12">
                  <FileText className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                  <p className="text-gray-500">Нажмите "Сформировать" для создания детального отчета</p>
                </div>
              ) : reportFormat === 'detailed' && reportResult ? (
                <>
                  {/* Report Meta Info */}
                  <div className="bg-gray-50 rounded-lg p-4 mb-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <p className="text-xs text-gray-500">Период</p>
                        <p className="text-sm font-medium text-gray-900">
                          {new Date(reportResult.meta.period.startDate).toLocaleDateString('ru-RU')} - {new Date(reportResult.meta.period.endDate).toLocaleDateString('ru-RU')}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Всего записей</p>
                        <p className="text-sm font-medium text-gray-900">{reportResult.meta.totalRecords}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Тип отчета</p>
                        <p className="text-sm font-medium text-gray-900">
                          {reportResult.meta.filters.reportType === 'by_days' && 'По дням'}
                          {reportResult.meta.filters.reportType === 'by_organizations' && 'По организациям'}
                          {reportResult.meta.filters.reportType === 'by_locations' && 'По местам выдачи'}
                          {reportResult.meta.filters.reportType === 'issued_orders' && 'Отчет по выдаче'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {reportResult.data.length === 0 ? (
                    <div className="text-center py-8">
                      <p className="text-gray-500">Нет данных по заданным параметрам</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b border-gray-200">
                            <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Организация</th>
                            <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Место выдачи</th>
                            <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Табельный №</th>
                            <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">ФИО сотрудника</th>
                            <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Тип питания</th>
                            <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Меню</th>
                            <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Дата</th>
                            {reportResult.meta.filters.reportType === 'issued_orders' && (
                              <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Время выдачи</th>
                            )}
                            <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Статус</th>
                          </tr>
                        </thead>
                        <tbody>
                          {reportResult.data.map((item) => (
                            <tr key={item.id} className="border-b border-gray-100 hover:bg-gray-50">
                              <td className="py-3 px-4 text-sm text-gray-900">{item.organization}</td>
                              <td className="py-3 px-4 text-sm text-gray-600">{item.location}</td>
                              <td className="py-3 px-4 text-sm text-gray-600">{item.employeeId}</td>
                              <td className="py-3 px-4 text-sm text-gray-600">{item.employeeName}</td>
                              <td className="py-3 px-4 text-sm text-gray-600">
                                {item.mealType === 'breakfast' && t('order.breakfast')}
                                {item.mealType === 'lunch' && t('order.lunch')}
                                {item.mealType === 'dinner' && t('order.dinner')}
                                {item.mealType === 'night' && t('order.night')}
                              </td>
                              <td className="py-3 px-4 text-sm text-gray-600">
                                {item.menuLanguage === 'turkish' ? 'TR' : item.menuLanguage === 'russian' ? 'RU' : '-'}
                              </td>
                              <td className="py-3 px-4 text-sm text-gray-600">
                                {new Date(item.date).toLocaleDateString('ru-RU')}
                              </td>
                              {reportResult.meta.filters.reportType === 'issued_orders' && (
                                <td className="py-3 px-4 text-sm text-gray-600">
                                  {item.deliveryTime 
                                    ? new Date(item.deliveryTime).toLocaleString('ru-RU', {
                                        day: '2-digit',
                                        month: '2-digit',
                                        year: 'numeric',
                                        hour: '2-digit',
                                        minute: '2-digit'
                                      })
                                    : '—'
                                  }
                                </td>
                              )}
                              <td className="py-3 px-4 text-sm">
                                <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                                  item.status === 'confirmed' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'
                                }`}>
                                  {item.status === 'confirmed' ? 'Подтвержден' : 'Выдан'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </>
              ) : reportFormat === 'summary' && !summaryReportResult ? (
                <div className="text-center py-12">
                  <FileText className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                  <p className="text-gray-500">Нажмите "Сформировать" для создания сводного отчета</p>
                </div>
              ) : reportFormat === 'summary' && summaryReportResult ? (
                <SummaryReport data={summaryReportResult} />
              ) : null}
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  );
};
