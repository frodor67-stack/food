import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Printer, QrCode } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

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

  const handleUserToggle = (userId: number) => {
    setSelectedUserIds(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const handleSelectAll = () => {
    if (selectedUserIds.length === eligibleUsers.length) {
      setSelectedUserIds([]);
    } else {
      setSelectedUserIds(eligibleUsers.map(u => u.id));
    }
  };

  const eligibleUsers = users.filter(u => 
    u.fullName && u.employeeId && u.organizationId
  );

  const handleGenerate = async () => {
    if (selectedUserIds.length === 0) {
      toast({
        title: t('qr.generationError'),
        description: t('qr.selectAtLeastOne'),
        variant: "destructive"
      });
      return;
    }

    // Проверка на максимум 100 пользователей
    if (selectedUserIds.length > 100) {
      toast({
        title: t('qr.generationError'),
        description: `Максимум 100 пользователей за раз. Выбрано: ${selectedUserIds.length}`,
        variant: "destructive"
      });
      return;
    }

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

  const handlePrint = () => {
    // Закрываем все toast уведомления перед печатью
    const toasts = document.querySelectorAll('[data-sonner-toast]');
    toasts.forEach(toast => {
      const dismissButton = toast.querySelector('[data-close-button]');
      if (dismissButton) {
        (dismissButton as HTMLElement).click();
      }
    });
    
    // Небольшая задержка для применения изменений
    setTimeout(() => {
      window.print();
    }, 100);
  };

  const getGridColumns = () => {
    switch (qrPerPage) {
      case "2": return "grid-cols-1 md:grid-cols-2";
      case "4": return "grid-cols-2";
      case "6": return "grid-cols-2 md:grid-cols-3";
      case "9": return "grid-cols-3";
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
    <>
      <style>{`
        @page {
          size: A4 portrait;
          margin: 10mm;
        }
        
        @media print {
          * {
            box-shadow: none !important;
            -webkit-box-shadow: none !important;
          }
          
          body * {
            visibility: hidden !important;
          }
          
          #qr-print-content,
          #qr-print-content * {
            visibility: visible !important;
          }
          
          #qr-print-content {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
          }
          
          .hide-on-print {
            display: none !important;
          }
          
          .show-on-print {
            display: block !important;
          }
          
          [data-radix-dialog-overlay],
          [data-radix-dialog-close],
          button[aria-label="Close"],
          [data-radix-toast-viewport],
          [data-radix-toast-provider],
          [data-sonner-toaster],
          [data-sonner-toast],
          [data-sonner-toast-close],
          [data-sonner-toaster] *,
          ol[data-sonner-toaster],
          li[data-sonner-toast],
          [role="status"],
          .Toaster,
          .toast {
            display: none !important;
            visibility: hidden !important;
            opacity: 0 !important;
            height: 0 !important;
            width: 0 !important;
            overflow: hidden !important;
            position: absolute !important;
            left: -9999px !important;
          }
          
          body,
          html {
            margin: 0 !important;
            padding: 0 !important;
          }
          
          [data-radix-dialog-content] {
            position: static !important;
            max-width: 100% !important;
            max-height: none !important;
            transform: none !important;
            padding: 0 !important;
            margin: 0 !important;
            border: none !important;
            box-shadow: none !important;
            -webkit-box-shadow: none !important;
            overflow: visible !important;
            background: white !important;
          }
          
          [data-radix-dialog-content] > button,
          [data-radix-dialog-content] button {
            display: none !important;
          }
          
          [data-radix-dialog-content] > div {
            page-break-inside: auto !important;
          }
          
          #qr-print-content {
            width: 100% !important;
            border: none !important;
            box-shadow: none !important;
            -webkit-box-shadow: none !important;
            background: none !important;
            text-align: left !important;
            padding: 0 !important;
            margin: 0 !important;
            line-height: 0 !important;
          }
          
          .qr-print-item {
            display: inline-block !important;
            vertical-align: top;
            border: 2px solid #000;
            margin: 5px;
            padding: 10px;
            text-align: center;
            box-sizing: content-box;
            page-break-inside: avoid;
          }
          
          .qr-print-item img {
            display: block !important;
            margin: 0 auto 8px !important;
            width: auto !important;
            height: auto !important;
            max-width: none !important;
            min-width: auto !important;
          }
          
          .qr-print-item div {
            display: block !important;
          }
        }
      `}</style>

      <Dialog open={open} onOpenChange={onOpenChange}>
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
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* User Selection */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>{t('qr.selectUsers')}</Label>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={handleSelectAll}
                  data-testid="button-select-all-users"
                >
                  {selectedUserIds.length === eligibleUsers.length ? t('common.reset') : t('common.all')}
                </Button>
              </div>
              
              <div className="border rounded-lg p-4 max-h-96 overflow-y-auto space-y-2">
                {eligibleUsers.map(user => {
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
                })}
              </div>

              <div 
                className={`text-sm ${selectedUserIds.length > 100 ? 'text-red-600 font-semibold' : 'text-gray-500'}`}
                data-testid="text-selected-users-count"
              >
                {t('qr.selectedUsers')}: {selectedUserIds.length} / 100
                {selectedUserIds.length > 100 && (
                  <span className="ml-2">⚠️ Превышен лимит!</span>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div>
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

            {/* Print Area - Inside Dialog */}
            <div id="qr-print-content" className="show-on-print" style={{ display: 'none', border: 'none', boxShadow: 'none' }}>
              {generatedQRCodes.map((qr, idx) => {
                return (
                  <div key={idx} className="qr-print-item" style={{ 
                    width: `${parseInt(qrSize) + 40}px`,
                    display: 'inline-block'
                  }}>
                    <img 
                      src={qr.qrCode} 
                      alt={qr.fullName} 
                      width={parseInt(qrSize)} 
                      height={parseInt(qrSize)}
                      style={{ width: `${qrSize}px`, height: `${qrSize}px` }}
                    />
                    <div style={{ fontWeight: 'bold', fontSize: '14px', marginBottom: '4px', lineHeight: '1.2' }}>
                      {qr.fullName}
                    </div>
                    <div style={{ fontSize: '12px', marginBottom: '3px', lineHeight: '1.2' }}>
                      {qr.employeeId}
                    </div>
                    <div style={{ fontSize: '11px', color: '#666', lineHeight: '1.2' }}>
                      {qr.organization}
                    </div>
                  </div>
                );
              })}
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
    </Dialog>
    </>
  );
}
