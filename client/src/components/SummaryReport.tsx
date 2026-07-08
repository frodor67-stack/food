import { MapPin } from "lucide-react";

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
            <p className="text-xs text-gray-500">Местоположений</p>
            <p className="text-sm font-medium text-gray-900">{data.locations.length}</p>
          </div>
        </div>
      </div>

      {data.locations.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-gray-500">Нет данных по заданным параметрам</p>
        </div>
      ) : (
        <div className="space-y-8">
          {data.locations.map((location) => (
            <div key={location.id} className="border border-gray-200 rounded-lg overflow-hidden">
              {/* Location Header */}
              <div className="bg-purple-50 border-b border-purple-100 px-6 py-4">
                <div className="flex items-center gap-3">
                  <MapPin className="w-5 h-5 text-purple-600" />
                  <div>
                    <h3 className="text-base font-semibold text-gray-900">{location.name}</h3>
                  </div>
                </div>
              </div>

              {/* Pickup Locations Table */}
              <div className="overflow-x-auto">
                <table className="w-full table-fixed min-w-[900px]">
                  <colgroup>
                    <col style={{ width: '200px' }} />
                    <col style={{ width: '100px' }} />
                    <col style={{ width: '100px' }} />
                    <col style={{ width: '100px' }} />
                    <col style={{ width: '100px' }} />
                    <col style={{ width: '100px' }} />
                    <col style={{ width: '100px' }} />
                    <col style={{ width: '100px' }} />
                  </colgroup>
                  <thead>
                    <tr className="border-b border-gray-200 bg-gray-50">
                      <th className="text-left py-3 px-6 text-sm font-medium text-gray-700">Точка выдачи</th>
                      <th className="text-center py-3 px-4 text-sm font-medium text-gray-700">Всего</th>
                      <th className="text-center py-3 px-4 text-sm font-medium text-gray-700">Обед РУ</th>
                      <th className="text-center py-3 px-4 text-sm font-medium text-gray-700">Обед TR</th>
                      <th className="text-center py-3 px-4 text-sm font-medium text-gray-700">Ужин РУ</th>
                      <th className="text-center py-3 px-4 text-sm font-medium text-gray-700">Ужин TR</th>
                      <th className="text-center py-3 px-4 text-sm font-medium text-gray-700">Завтрак РУ</th>
                      <th className="text-center py-3 px-4 text-sm font-medium text-gray-700">Завтрак TR</th>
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
                    <tr className="bg-purple-50 border-t-2 border-purple-200 font-semibold">
                      <td className="py-3 px-6 text-sm text-gray-900">Итого по {location.name}</td>
                      <td className="py-3 px-4 text-sm text-center text-purple-900">{location.subtotal.total}</td>
                      <td className="py-3 px-4 text-sm text-center text-gray-700">{location.subtotal.lunchRussian ?? 0}</td>
                      <td className="py-3 px-4 text-sm text-center text-gray-700">{location.subtotal.lunchTurkish ?? 0}</td>
                      <td className="py-3 px-4 text-sm text-center text-gray-700">{location.subtotal.dinnerRussian ?? 0}</td>
                      <td className="py-3 px-4 text-sm text-center text-gray-700">{location.subtotal.dinnerTurkish ?? 0}</td>
                      <td className="py-3 px-4 text-sm text-center text-gray-700">{location.subtotal.breakfastRussian ?? 0}</td>
                      <td className="py-3 px-4 text-sm text-center text-gray-700">{location.subtotal.breakfastTurkish ?? 0}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          ))}

          {/* Grand Total */}
          <div className="border-2 border-green-200 rounded-lg overflow-hidden bg-green-50">
            <div className="overflow-x-auto">
              <table className="w-full table-fixed min-w-[900px]">
                <colgroup>
                  <col style={{ width: '200px' }} />
                  <col style={{ width: '100px' }} />
                  <col style={{ width: '100px' }} />
                  <col style={{ width: '100px' }} />
                  <col style={{ width: '100px' }} />
                  <col style={{ width: '100px' }} />
                  <col style={{ width: '100px' }} />
                  <col style={{ width: '100px' }} />
                </colgroup>
                <tbody>
                  <tr className="font-bold">
                    <td className="py-4 px-6 text-base text-gray-900">Общий итог</td>
                    <td className="py-4 px-4 text-base text-center text-green-900">{data.grandTotal.total}</td>
                    <td className="py-4 px-4 text-base text-center text-gray-800">{data.grandTotal.lunchRussian ?? 0}</td>
                    <td className="py-4 px-4 text-base text-center text-gray-800">{data.grandTotal.lunchTurkish ?? 0}</td>
                    <td className="py-4 px-4 text-base text-center text-gray-800">{data.grandTotal.dinnerRussian ?? 0}</td>
                    <td className="py-4 px-4 text-base text-center text-gray-800">{data.grandTotal.dinnerTurkish ?? 0}</td>
                    <td className="py-4 px-4 text-base text-center text-gray-800">{data.grandTotal.breakfastRussian ?? 0}</td>
                    <td className="py-4 px-4 text-base text-center text-gray-800">{data.grandTotal.breakfastTurkish ?? 0}</td>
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
