import { Building2 } from "lucide-react";

interface SummaryReportLocation {
  id: number;
  name: string;
  total: number;
  breakfast: number;
  lunch: number;
  dinner: number;
  night: number;
}

interface SummaryReportOrganization {
  id: number;
  name: string;
  code: string;
  pickupLocations: SummaryReportLocation[];
  subtotal: {
    total: number;
    breakfast: number;
    lunch: number;
    dinner: number;
    night: number;
  };
}

interface SummaryReportData {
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
  organizations: SummaryReportOrganization[];
  grandTotal: {
    total: number;
    breakfast: number;
    lunch: number;
    dinner: number;
    night: number;
  };
}

interface SummaryReportProps {
  data: SummaryReportData;
}

export const SummaryReport = ({ data }: SummaryReportProps): JSX.Element => {
  return (
    <>
      {/* Report Meta Info */}
      <div className="bg-gray-50 rounded-lg p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <p className="text-xs text-gray-500">Период</p>
            <p className="text-sm font-medium text-gray-900">
              {new Date(data.meta.period.startDate).toLocaleDateString('ru-RU')} - {new Date(data.meta.period.endDate).toLocaleDateString('ru-RU')}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Всего заказов</p>
            <p className="text-sm font-medium text-gray-900">{data.grandTotal.total}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Организаций</p>
            <p className="text-sm font-medium text-gray-900">{data.organizations.length}</p>
          </div>
        </div>
      </div>

      {data.organizations.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-gray-500">Нет данных по заданным параметрам</p>
        </div>
      ) : (
        <div className="space-y-8">
          {data.organizations.map((org) => (
            <div key={org.id} className="border border-gray-200 rounded-lg overflow-hidden">
              {/* Organization Header */}
              <div className="bg-blue-50 border-b border-blue-100 px-6 py-4">
                <div className="flex items-center gap-3">
                  <Building2 className="w-5 h-5 text-blue-600" />
                  <div>
                    <h3 className="text-base font-semibold text-gray-900">{org.name}</h3>
                    <p className="text-sm text-gray-600">{org.code}</p>
                  </div>
                </div>
              </div>

              {/* Pickup Locations Table */}
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200 bg-gray-50">
                      <th className="text-left py-3 px-6 text-sm font-medium text-gray-700">Точка выдачи</th>
                      <th className="text-center py-3 px-4 text-sm font-medium text-gray-700">Всего</th>
                      <th className="text-center py-3 px-4 text-sm font-medium text-gray-700">Завтрак</th>
                      <th className="text-center py-3 px-4 text-sm font-medium text-gray-700">Обед</th>
                      <th className="text-center py-3 px-4 text-sm font-medium text-gray-700">Ужин</th>
                      <th className="text-center py-3 px-4 text-sm font-medium text-gray-700">Ночное</th>
                    </tr>
                  </thead>
                  <tbody>
                    {org.pickupLocations.map((location) => (
                      <tr key={location.id} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-3 px-6 text-sm text-gray-900">{location.name}</td>
                        <td className="py-3 px-4 text-sm text-center font-medium text-gray-900">{location.total}</td>
                        <td className="py-3 px-4 text-sm text-center text-gray-600">{location.breakfast || '—'}</td>
                        <td className="py-3 px-4 text-sm text-center text-gray-600">{location.lunch || '—'}</td>
                        <td className="py-3 px-4 text-sm text-center text-gray-600">{location.dinner || '—'}</td>
                        <td className="py-3 px-4 text-sm text-center text-gray-600">{location.night || '—'}</td>
                      </tr>
                    ))}
                    {/* Subtotal Row */}
                    <tr className="bg-blue-50 border-t-2 border-blue-200 font-semibold">
                      <td className="py-3 px-6 text-sm text-gray-900">Итого по {org.name}</td>
                      <td className="py-3 px-4 text-sm text-center text-blue-900">{org.subtotal.total}</td>
                      <td className="py-3 px-4 text-sm text-center text-gray-700">{org.subtotal.breakfast || '—'}</td>
                      <td className="py-3 px-4 text-sm text-center text-gray-700">{org.subtotal.lunch || '—'}</td>
                      <td className="py-3 px-4 text-sm text-center text-gray-700">{org.subtotal.dinner || '—'}</td>
                      <td className="py-3 px-4 text-sm text-center text-gray-700">{org.subtotal.night || '—'}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          ))}

          {/* Grand Total */}
          <div className="border-2 border-green-200 rounded-lg overflow-hidden bg-green-50">
            <div className="overflow-x-auto">
              <table className="w-full">
                <tbody>
                  <tr className="font-bold">
                    <td className="py-4 px-6 text-base text-gray-900">Общий итог</td>
                    <td className="py-4 px-4 text-base text-center text-green-900">{data.grandTotal.total}</td>
                    <td className="py-4 px-4 text-base text-center text-gray-800">{data.grandTotal.breakfast || '—'}</td>
                    <td className="py-4 px-4 text-base text-center text-gray-800">{data.grandTotal.lunch || '—'}</td>
                    <td className="py-4 px-4 text-base text-center text-gray-800">{data.grandTotal.dinner || '—'}</td>
                    <td className="py-4 px-4 text-base text-center text-gray-800">{data.grandTotal.night || '—'}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
