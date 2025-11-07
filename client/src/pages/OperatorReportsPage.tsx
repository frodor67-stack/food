import { useAuth } from "@/context/AuthContext";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import type { PickupLocation, Location } from "@shared/schema";
import { OperatorHeader } from "@/components/OperatorHeader";
import { OperatorReports } from "@/components/OperatorReports";
import { useLanguage } from "@/context/LanguageContext";
import { Button } from "@/components/ui/button";
import { Package } from "lucide-react";
import { useMemo } from "react";

export default function OperatorReportsPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { t } = useLanguage();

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
  const allowedPickupLocations = useMemo(() => {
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

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <OperatorHeader
        title={t('operator.reports')}
        subtitle={user.fullName || undefined}
        pickupLocations={[]}
        selectedPickupLocationId=""
        onPickupLocationChange={() => {}}
        actions={
          <>
            <Button
              onClick={() => setLocation("/operator/orders")}
              variant="outline"
              className="mr-2"
              data-testid="button-back-to-orders"
            >
              {t('operator.ordersList')}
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
        <OperatorReports 
          pickupLocations={allowedPickupLocations}
        />
      </main>
    </div>
  );
}
