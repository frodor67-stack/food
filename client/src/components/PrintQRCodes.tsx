import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Printer, QrCode, Search, Check, ChevronsUpDown, X } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { LoadingDialog } from "@/components/LoadingDialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Separator } from "@/components/ui/separator";

interface User {
  id: number;
  username: string;
  fullName: string;
  employeeId: string;
  organizationId: number | null;
}

interface Organization {
  id: number;
  name: string;
}

interface QRCodeData {
  userId: number;
  fullName: string;
  employeeId: string;
  organization: string;
  qrCode: string;
}

interface PrintQRCodesProps {
  users: User[];
  organizations: Organization[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function PrintQRCodes({ users, organizations, open, onOpenChange }: PrintQRCodesProps) {
  const { toast } = useToast();
  const { t } = useLanguage();
  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);
  const [qrSize, setQrSize] = useState<string>("300");
  const [qrPerPage, setQrPerPage] = useState<string>("4");
  const [generatedQRCodes, setGeneratedQRCodes] = useState<QRCodeData[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [selectedOrgIds, setSelectedOrgIds] = useState<number[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Сброс состояния при закрытии диалога
  const handleDialogChange = (isOpen: boolean) => {
    if (!isOpen) {
      // Сбрасываем все состояния
      setShowPreview(false);
      setSelectedUserIds([]);
      setGeneratedQRCodes([]);
      setQrSize("300");
      setQrPerPage("4");
      setSelectedOrgIds([]);
      setSearchQuery("");
    }
    onOpenChange(isOpen);
  };

  const handleUserToggle = (userId: number) => {
    setSelectedUserIds(prev =>
      prev.includes(userId)
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const handleSelectAll = () => {
    if (selectedUserIds.length === filteredUsers.length) {
      setSelectedUserIds([]);
    } else {
      setSelectedUserIds(filteredUsers.map(u => u.id));
    }
  };

  // Базовые пользователи с полными данными
  const eligibleUsers = users.filter(u =>
    u.fullName && u.employeeId && u.organizationId
  );

  // Фильтрованные пользователи (с учетом организации и поиска)
  const filteredUsers = eligibleUsers.filter(user => {
    // Фильтр по организации (множественный выбор)
    if (selectedOrgIds.length > 0 && (!user.organizationId || !selectedOrgIds.includes(user.organizationId))) {
      return false;
    }

    // Фильтр по поисковому запросу
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      const matchesName = user.fullName.toLowerCase().includes(query);
      const matchesEmployeeId = user.employeeId.toLowerCase().includes(query);
      return matchesName || matchesEmployeeId;
    }

    return true;
  });

  const handleGenerate = async () => {
    if (selectedUserIds.length === 0) {
      toast({
        title: t('qr.generationError'),
        description: t('qr.selectAtLeastOne'),
        variant: "destructive"
      });
      return;
    }

    // Лимит 300 пользователей убран по запросу

    // Валидация qrSize
    const parsedSize = parseInt(qrSize);
    if (isNaN(parsedSize) || parsedSize < 100 || parsedSize > 600) {
      toast({
        title: t('qr.generationError'),
        description: "QR code size must be between 100 and 600 pixels",
        variant: "destructive"
      });
      return;
    }

    setIsGenerating(true);
    setGeneratedQRCodes([]); // Очищаем предыдущие результаты

    try {
      const response = await apiRequest(
        "/api/admin/users/batch-qr-codes",
        "POST",
        {
          userIds: selectedUserIds,
          qrSize: parsedSize
        }
      ) as { qrCodes: QRCodeData[] };

      if (response.qrCodes.length === 0) {
        toast({
          title: t('qr.generationError'),
          description: "No QR codes could be generated. Check if selected users have required data.",
          variant: "destructive"
        });
        return;
      }

      setGeneratedQRCodes(response.qrCodes);
      setShowPreview(true);

      // Исправлен toast: используем количество без конкатенации
      toast({
        title: t('qr.generatedSuccess'),
        description: `${response.qrCodes.length} ${response.qrCodes.length === 1 ? 'QR code' : 'QR codes'}`
      });
    } catch (error: any) {
      console.error("QR generation error:", error);
      toast({
        title: t('qr.generationError'),
        description: error.message || "An unexpected error occurred",
        variant: "destructive"
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const selectedOrgsText = selectedOrgIds.length === 0
    ? t('common.all')
    : `${selectedOrgIds.length} ${t('common.selected')}`;

  const toggleOrg = (orgId: number) => {
    setSelectedOrgIds(current =>
      current.includes(orgId)
        ? current.filter(id => id !== orgId)
        : [...current, orgId]
    );
  };

  const handlePrint = () => {
    // Определяем количество колонок в зависимости от qrPerPage
    const getColumns = () => {
      switch (qrPerPage) {
        case "2": return 2;
        case "4": return 2;
        case "6": return 3;
        case "9": return 3;
        case "16": return 4;
        case "20": return 4;
        default: return 2;
      }
    };

    const columns = getColumns();

    // Создаем HTML для печати
    const printHTML = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>QR Codes Print</title>
          <style>
            @page {
              size: A4 portrait;
              margin: 10mm;
            }
            body {
              margin: 0;
              padding: 0;
              font-family: Arial, sans-serif;
            }
            .qr-grid {
              display: grid;
              grid-template-columns: repeat(${columns}, 1fr);
              gap: 0;
              width: 100%;
            }
            .qr-item {
              border: 1px solid #000;
              padding: 4px;
              text-align: center;
              page-break-inside: avoid;
              break-inside: avoid;
            }
            .qr-item img {
              display: block;
              margin: 0 auto 6px;
              max-width: 100%;
            }
          </style>
        </head>
        <body>
          <div class="qr-grid">
            ${generatedQRCodes.map(qr => `
              <div class="qr-item">
                <img src="${qr.qrCode}" alt="${qr.fullName}" style="width: ${qrSize}px; height: ${qrSize}px;">
                <div style="font-weight: bold; font-size: 13px; margin-bottom: 3px; line-height: 1.2;">${qr.fullName}</div>
                <div style="font-size: 11px; margin-bottom: 2px; line-height: 1.2;">${qr.employeeId}</div>
                <div style="font-size: 10px; color: #666; line-height: 1.2;">${qr.organization}</div>
              </div>
            `).join('')}
          </div>
        </body>
      </html>
    `;

    // Открываем новое окно и печатаем
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(printHTML);
      printWindow.document.close();
      printWindow.focus();

      // Автоматически закрываем окно после завершения печати
      printWindow.onafterprint = () => {
        printWindow.close();
      };

      setTimeout(() => {
        printWindow.print();
      }, 250);
    }
  };

  const getGridColumns = () => {
    switch (qrPerPage) {
      case "2": return "grid-cols-1 md:grid-cols-2";
      case "4": return "grid-cols-2";
      case "6": return "grid-cols-2 md:grid-cols-3";
      case "9": return "grid-cols-3";
      case "16": return "grid-cols-4";
      case "20": return "grid-cols-4";
      default: return "grid-cols-2";
    }
  };

  const getCardSize = () => {
    const size = parseInt(qrSize);
    // Уменьшаем размеры для более компактного отображения
    return {
      width: `${size + 60}px`,
      minHeight: `${size + 100}px`
    };
  };

  return (
    <Dialog open={open} onOpenChange={handleDialogChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto print:!border-0 print:!shadow-none">
        <DialogHeader className="hide-on-print">
          <DialogTitle className="flex items-center gap-2">
            <QrCode className="w-5 h-5" />
            {t('qr.printQRCodes')}
          </DialogTitle>
          <DialogDescription>
            {t('qr.printQRCodesDescription')}
          </DialogDescription>
        </DialogHeader>

        {!showPreview ? (
          <div className="space-y-6 hide-on-print">
            {/* Settings */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t('qr.qrSize')}</Label>
                <Select value={qrSize} onValueChange={setQrSize}>
                  <SelectTrigger data-testid="select-qr-size">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="200">{t('qr.qrSizeSmall')}</SelectItem>
                    <SelectItem value="300">{t('qr.qrSizeMedium')}</SelectItem>
                    <SelectItem value="400">{t('qr.qrSizeLarge')}</SelectItem>
                    <SelectItem value="500">{t('qr.qrSizeXLarge')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>{t('qr.qrPerPage')}</Label>
                <Select value={qrPerPage} onValueChange={setQrPerPage}>
                  <SelectTrigger data-testid="select-qr-per-page">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="2">{t('qr.qrPerPage2')}</SelectItem>
                    <SelectItem value="4">{t('qr.qrPerPage4')}</SelectItem>
                    <SelectItem value="6">{t('qr.qrPerPage6')}</SelectItem>
                    <SelectItem value="9">{t('qr.qrPerPage9')}</SelectItem>
                    <SelectItem value="16">16 QR (4×4)</SelectItem>
                    <SelectItem value="20">20 QR (4×5)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Filters */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t('qr.organization')}</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      className="w-full justify-between"
                      data-testid="select-filter-organization"
                    >
                      <div className="flex gap-1 flex-wrap">
                        {selectedOrgIds.length === 0 ? (
                          t('common.all')
                        ) : selectedOrgIds.length <= 2 ? (
                          selectedOrgIds.map(id => {
                            const org = organizations.find(o => o.id === id);
                            return org ? <Badge variant="secondary" key={id} className="mr-1">{org.name}</Badge> : null;
                          })
                        ) : (
                          <Badge variant="secondary">{selectedOrgIds.length} {t('common.selected')}</Badge>
                        )}
                      </div>
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[400px] p-0" align="start">
                    <Command>
                      <CommandInput placeholder={t('common.search')} />
                      <CommandList>
                        <CommandEmpty>{t('common.notFound')}</CommandEmpty>
                        <CommandGroup>
                          <CommandItem
                            onSelect={() => setSelectedOrgIds([])}
                            className="justify-center text-center font-medium cursor-pointer"
                          >
                            {selectedOrgIds.length === 0
                              ? "Выбраны все организации (сбросить)"
                              : "Сбросить выбор (выбрать все)"
                            }
                          </CommandItem>
                          <Separator className="my-1" />
                          {organizations.map((org) => (
                            <CommandItem
                              key={org.id}
                              onSelect={() => toggleOrg(org.id)}
                            >
                              <div
                                className={cn(
                                  "mr-2 flex h-4 w-4 items-center justify-center rounded-sm border border-primary",
                                  selectedOrgIds.includes(org.id)
                                    ? "bg-primary text-primary-foreground"
                                    : "opacity-50 [&_svg]:invisible"
                                )}
                              >
                                <Check className={cn("h-4 w-4")} />
                              </div>
                              {org.name}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>

              <div className="space-y-2">
                <Label>{t('common.search')}</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t('common.searchPlaceholder')}
                    className="pl-10"
                    data-testid="input-search-users"
                  />
                  {searchQuery && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute right-1 top-1/2 transform -translate-y-1/2 h-7 w-7"
                      onClick={() => setSearchQuery("")}
                    >
                      <X className="h-4 w-4 text-gray-400" />
                    </Button>
                  )}
                </div>
              </div>
            </div>

            {/* User Selection */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>
                  {t('qr.selectUsers')}
                  <span className="text-sm text-gray-500 ml-2">
                    ({filteredUsers.length} {filteredUsers.length === 1 ? 'сотрудник' : 'сотрудников'})
                  </span>
                </Label>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSelectAll}
                  data-testid="button-select-all-users"
                >
                  {selectedUserIds.length === filteredUsers.length ? t('common.reset') : t('common.all')}
                </Button>
              </div>

              <div className="border rounded-lg p-4 max-h-96 overflow-y-auto space-y-2">
                {filteredUsers.length === 0 ? (
                  <div className="text-center text-gray-500 py-8">
                    {selectedOrgIds.length > 0 && searchQuery ?
                      "Нет сотрудников, соответствующих выбранным фильтрам" :
                      t('common.ordersNotFound')}
                  </div>
                ) : (
                  filteredUsers.map(user => {
                    const org = organizations.find(o => o.id === user.organizationId);
                    return (
                      <div
                        key={user.id}
                        className="flex items-center space-x-2 p-2 hover:bg-gray-50 rounded"
                      >
                        <Checkbox
                          checked={selectedUserIds.includes(user.id)}
                          onCheckedChange={() => handleUserToggle(user.id)}
                          data-testid={`checkbox-user-${user.id}`}
                        />
                        <div className="flex-1">
                          <div className="font-medium">{user.fullName}</div>
                          <div className="text-sm text-gray-500">
                            {user.employeeId} • {org?.name || t('common.notSpecified')}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div
                className="text-sm text-gray-500"
                data-testid="text-selected-users-count"
              >
                {t('qr.selectedUsers')}: {selectedUserIds.length}
              </div>
            </div>
          </div>
        ) : (
          <div id="qr-preview-and-print-container">
            {/* Preview */}
            <div className="hide-on-print">
              <h3 className="font-semibold mb-2">
                {t('qr.preview')} ({generatedQRCodes.length} {generatedQRCodes.length === 1 ? 'QR код' : 'QR кодов'})
              </h3>
              {generatedQRCodes.length === 0 ? (
                <div className="border rounded-lg p-8 bg-gray-50 text-center text-gray-500">
                  {t('common.noData')}
                </div>
              ) : (
                <div className="border rounded-lg p-4 bg-gray-50 max-h-96 overflow-y-auto">
                  <div className={`grid ${getGridColumns()} gap-4`}>
                    {generatedQRCodes.map((qr, idx) => (
                      <div key={idx} className="border rounded p-3 bg-white text-center" style={getCardSize()}>
                        <img src={qr.qrCode} alt={qr.fullName} className="mx-auto mb-2" style={{ width: qrSize + 'px' }} />
                        <div className="font-semibold text-sm">{qr.fullName}</div>
                        <div className="text-xs text-gray-600">{qr.employeeId}</div>
                        <div className="text-xs text-gray-500">{qr.organization}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

          </div>
        )}

        <DialogFooter className="hide-on-print">
          {!showPreview ? (
            <Button
              onClick={handleGenerate}
              disabled={isGenerating || selectedUserIds.length === 0}
              data-testid="button-generate-qr"
            >
              <QrCode className="w-4 h-4 mr-2" />
              {isGenerating ? t('qr.generating') : t('qr.generateAndPrint')}
            </Button>
          ) : (
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setShowPreview(false)}
                data-testid="button-back-to-settings"
              >
                {t('common.back')}
              </Button>
              <Button
                onClick={handlePrint}
                data-testid="button-print"
              >
                <Printer className="w-4 h-4 mr-2" />
                {t('qr.print')}
              </Button>
            </div>
          )}
        </DialogFooter>
      </DialogContent>

      <LoadingDialog
        open={isGenerating}
        title={t('qr.generating')}
        description={t('qr.generatingQRCodes')}
      />
    </Dialog>
  );
}
