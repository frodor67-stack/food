import { storage } from '../storage';
import type { Order, Organization, PickupLocation, Location } from '@shared/schema';

export interface ReportFilters {
    startDate: string;
    endDate: string;
    organizationIds?: number[];
    pickupLocationIds?: number[];
    mealTypes?: string[];
    reportType?: "by_days" | "by_organizations" | "by_locations" | "issued_orders";
}

export interface OperatorReportFilters {
    operatorId: number;
    startDate: string;
    endDate: string;
    pickupLocationId?: string;
    mealType?: string;
    mealTypes?: string[];
}

/**
 * Report Service
 * Handles report generation for operators and admins
 */
export class ReportService {

    /**
     * Get summary report for operator
     */
    async getOperatorSummary(filters: { operatorId: number; startDate: string; endDate: string }) {
        const { operatorId, startDate, endDate } = filters;

        const operator = await storage.getUser(operatorId);
        if (!operator || operator.role !== 'operator') {
            throw new Error("Оператор не найден или нет прав");
        }

        // Use the common summary logic but filtered for operator
        return this.getAdminSummary({
            startDate,
            endDate,
            pickupLocationIds: operator.allowedLocationIds && operator.allowedLocationIds.length > 0
                ? (await storage.getAllPickupLocations())
                    .filter(pl => pl.locationId && operator.allowedLocationIds!.includes(pl.locationId))
                    .map(pl => pl.id)
                : (operator.pickupLocationId ? [operator.pickupLocationId] : undefined)
        });
    }

    /**
     * Get detailed report
     */
    async getAdminDetailed(filters: ReportFilters) {
        console.log("DEBUG: getAdminDetailed called with filters:", JSON.stringify(filters));
        const { startDate, endDate, organizationIds, pickupLocationIds, mealTypes, reportType } = filters;

        const allOrders = await storage.getAllOrders();
        const allUsers = await storage.getAllUsers();
        const allOrgs = await storage.getAllOrganizations();
        const allPickupLocs = await storage.getAllPickupLocations();

        // Filter orders
        let filteredOrders = allOrders.filter(order => {
            const orderDate = order.date;
            const matchesDate = orderDate >= startDate && orderDate <= endDate;
            const matchesPickup = !pickupLocationIds || pickupLocationIds.length === 0 || pickupLocationIds.includes(order.pickupLocationId);
            const matchesMeal = !mealTypes || mealTypes.length === 0 || mealTypes.includes(order.mealType);
            const matchesStatus = reportType === 'issued_orders' ? order.status === 'picked_up' : true;

            return matchesDate && matchesPickup && matchesMeal && matchesStatus;
        });

        // Filter by organization if provided
        if (organizationIds && organizationIds.length > 0) {
            const orgUserIds = allUsers.filter(u => u.organizationId && organizationIds.includes(u.organizationId)).map(u => u.id);
            filteredOrders = filteredOrders.filter(order => orgUserIds.includes(order.userId));
        }

        // Transform and enrich
        const reportData = filteredOrders.map(order => {
            const user = allUsers.find(u => u.id === order.userId);
            const org = user?.organizationId ? allOrgs.find(o => o.id === user.organizationId) : null;
            const pickupLoc = allPickupLocs.find(pl => pl.id === order.pickupLocationId);

            return {
                id: order.id,
                organization: org?.name || 'Unknown',
                organizationCode: org?.code || 'Unknown',
                location: pickupLoc?.name || 'Unknown',
                employeeId: user?.employeeId || 'Unknown',
                employeeName: user?.fullName || 'Unknown',
                mealType: order.mealType,
                menuLanguage: order.menuLanguage,
                date: order.date,
                status: order.status,
                totalAmount: order.totalAmount,
                createdAt: order.createdAt,
                deliveryTime: order.deliveryTime
            };
        });

        // Sort by date then by employee name
        reportData.sort((a, b) => {
            if (a.date !== b.date) return a.date.localeCompare(b.date);
            return a.employeeName.localeCompare(b.employeeName);
        });

        return {
            meta: {
                generatedAt: new Date().toISOString(),
                period: { startDate, endDate },
                totalRecords: reportData.length,
                filters: {
                    organizations: organizationIds,
                    pickupLocationIds,
                    reportType: reportType || 'by_days'
                }
            },
            data: reportData
        };
    }

    /**
     * Get summary report (grouped by location -> pickup location)
     */
    async getAdminSummary(filters: ReportFilters) {
        console.log("DEBUG: getAdminSummary called with filters:", JSON.stringify(filters));
        const { startDate, endDate, organizationIds, pickupLocationIds, mealTypes } = filters;

        const allOrders = await storage.getAllOrders();
        const allUsers = await storage.getAllUsers();
        const allPickupLocs = await storage.getAllPickupLocations();
        const allLocations = await storage.getAllLocations();

        // 1. Filter orders
        let filteredOrders = allOrders.filter(order => {
            const orderDate = order.date;
            const matchesDate = orderDate >= startDate && orderDate <= endDate;
            const matchesPickup = !pickupLocationIds || pickupLocationIds.length === 0 || pickupLocationIds.includes(order.pickupLocationId);
            const matchesMeal = !mealTypes || mealTypes.length === 0 || mealTypes.includes(order.mealType);

            return matchesDate && matchesPickup && matchesMeal;
        });

        if (organizationIds && organizationIds.length > 0) {
            const orgUserIds = allUsers.filter(u => u.organizationId && organizationIds.includes(u.organizationId)).map(u => u.id);
            filteredOrders = filteredOrders.filter(order => orgUserIds.includes(order.userId));
        }

        // 2. Group by Location and then PickupLocation
        const locationMap = new Map<number, {
            id: number;
            name: string;
            pickupMap: Map<number, any>;
        }>();

        // Initialize maps with all relevant locations and pickup locations
        allLocations.forEach(loc => {
            locationMap.set(loc.id, {
                id: loc.id,
                name: loc.name,
                pickupMap: new Map()
            });
        });

        // Add special "Unknown" location if needed
        const unknownLocId = -1;
        locationMap.set(unknownLocId, { id: unknownLocId, name: 'Неизвестная локация', pickupMap: new Map() });

        allPickupLocs.forEach(pl => {
            const locId = pl.locationId || unknownLocId;
            const locEntry = locationMap.get(locId);
            if (locEntry) {
                locEntry.pickupMap.set(pl.id, {
                    name: pl.name,
                    total: 0,
                    breakfastRussian: 0, breakfastTurkish: 0,
                    lunchRussian: 0, lunchTurkish: 0,
                    dinnerRussian: 0, dinnerTurkish: 0,
                    nightRussian: 0, nightTurkish: 0,
                    totalRussian: 0, totalTurkish: 0
                });
            }
        });

        // 3. Populate data
        filteredOrders.forEach(order => {
            const pl = allPickupLocs.find(p => p.id === order.pickupLocationId);
            const locId = pl?.locationId || unknownLocId;
            const locEntry = locationMap.get(locId);
            const plEntry = locEntry?.pickupMap.get(order.pickupLocationId);

            if (plEntry) {
                const isRussian = order.menuLanguage === 'russian' || !order.menuLanguage;
                const isTurkish = order.menuLanguage === 'turkish';

                plEntry.total++;
                if (isRussian) plEntry.totalRussian++;
                if (isTurkish) plEntry.totalTurkish++;

                const mealKey = order.mealType as 'breakfast' | 'lunch' | 'dinner' | 'night';
                if (isRussian) plEntry[`${mealKey}Russian`]++;
                if (isTurkish) plEntry[`${mealKey}Turkish`]++;
            }
        });

        // 4. Build final structure
        const resultLocations: any[] = [];
        let grandTotal = {
            total: 0,
            breakfastRussian: 0, breakfastTurkish: 0,
            lunchRussian: 0, lunchTurkish: 0,
            dinnerRussian: 0, dinnerTurkish: 0,
            nightRussian: 0, nightTurkish: 0,
            totalRussian: 0, totalTurkish: 0
        };

        const locationEntries = Array.from(locationMap.entries());
        for (const [locId, locData] of locationEntries) {
            const pickupLocations = Array.from(locData.pickupMap.values()).filter(pl => pl.total > 0);
            if (pickupLocations.length === 0) continue;

            const subtotal = {
                total: 0,
                breakfastRussian: 0, breakfastTurkish: 0,
                lunchRussian: 0, lunchTurkish: 0,
                dinnerRussian: 0, dinnerTurkish: 0,
                nightRussian: 0, nightTurkish: 0,
                totalRussian: 0, totalTurkish: 0
            };

            pickupLocations.forEach((pl: any) => {
                subtotal.total += pl.total;
                subtotal.breakfastRussian += pl.breakfastRussian;
                subtotal.breakfastTurkish += pl.breakfastTurkish;
                subtotal.lunchRussian += pl.lunchRussian;
                subtotal.lunchTurkish += pl.lunchTurkish;
                subtotal.dinnerRussian += pl.dinnerRussian;
                subtotal.dinnerTurkish += pl.dinnerTurkish;
                subtotal.nightRussian += pl.nightRussian;
                subtotal.nightTurkish += pl.nightTurkish;
                subtotal.totalRussian += pl.totalRussian;
                subtotal.totalTurkish += pl.totalTurkish;
            });

            resultLocations.push({
                id: locId,
                name: locData.name,
                pickupLocations,
                subtotal
            });

            grandTotal.total += subtotal.total;
            grandTotal.breakfastRussian += subtotal.breakfastRussian;
            grandTotal.breakfastTurkish += subtotal.breakfastTurkish;
            grandTotal.lunchRussian += subtotal.lunchRussian;
            grandTotal.lunchTurkish += subtotal.lunchTurkish;
            grandTotal.dinnerRussian += subtotal.dinnerRussian;
            grandTotal.dinnerTurkish += subtotal.dinnerTurkish;
            grandTotal.nightRussian += subtotal.nightRussian;
            grandTotal.nightTurkish += subtotal.nightTurkish;
            grandTotal.totalRussian += subtotal.totalRussian;
            grandTotal.totalTurkish += subtotal.totalTurkish;
        }

        return {
            meta: {
                generatedAt: new Date().toISOString(),
                period: { startDate, endDate },
                totalOrders: grandTotal.total,
                filters: {
                    organizations: organizationIds,
                    locations: pickupLocationIds,
                    mealTypes
                }
            },
            locations: resultLocations,
            grandTotal
        };
    }

    /**
     * Get organization summary (for operator or accountant)
     */
    async getOrganizationSummary(filters: ReportFilters) {
        const { startDate, endDate, organizationIds } = filters;

        const allOrders = await storage.getAllOrders();
        const allUsers = await storage.getAllUsers();
        const allOrgs = await storage.getAllOrganizations();

        // Filter orders by date
        let filteredOrders = allOrders.filter(order => order.date >= startDate && order.date <= endDate);

        // Group by organization
        const orgStats = new Map<number, any>();

        // Initialize with requested orgs or all orgs
        const orgsToInclude = organizationIds && organizationIds.length > 0
            ? allOrgs.filter(o => organizationIds.includes(o.id))
            : allOrgs;

        orgsToInclude.forEach(org => {
            orgStats.set(org.id, {
                id: org.id,
                name: org.name,
                code: org.code,
                breakfastRussian: 0, breakfastTurkish: 0,
                lunchRussian: 0, lunchTurkish: 0,
                dinnerRussian: 0, dinnerTurkish: 0,
                nightRussian: 0, nightTurkish: 0,
                totalRussian: 0, totalTurkish: 0,
                total: 0
            });
        });

        filteredOrders.forEach(order => {
            const user = allUsers.find(u => u.id === order.userId);
            if (!user || !user.organizationId) return;

            const stats = orgStats.get(user.organizationId);
            if (!stats) return;

            const isRussian = order.menuLanguage === 'russian' || !order.menuLanguage;
            const isTurkish = order.menuLanguage === 'turkish';

            stats.total++;
            if (isRussian) stats.totalRussian++;
            if (isTurkish) stats.totalTurkish++;

            const mealKey = order.mealType as 'breakfast' | 'lunch' | 'dinner' | 'night';
            if (isRussian) stats[`${mealKey}Russian`]++;
            if (isTurkish) stats[`${mealKey}Turkish`]++;
        });

        const organizations = Array.from(orgStats.values()).filter(o => o.total > 0);

        const grandTotal = organizations.reduce((acc, org) => {
            acc.total += org.total;
            acc.breakfastRussian += org.breakfastRussian;
            acc.breakfastTurkish += org.breakfastTurkish;
            acc.lunchRussian += org.lunchRussian;
            acc.lunchTurkish += org.lunchTurkish;
            acc.dinnerRussian += org.dinnerRussian;
            acc.dinnerTurkish += org.dinnerTurkish;
            acc.nightRussian += org.nightRussian;
            acc.nightTurkish += org.nightTurkish;
            acc.totalRussian += org.totalRussian;
            acc.totalTurkish += org.totalTurkish;
            return acc;
        }, {
            total: 0,
            breakfastRussian: 0, breakfastTurkish: 0,
            lunchRussian: 0, lunchTurkish: 0,
            dinnerRussian: 0, dinnerTurkish: 0,
            nightRussian: 0, nightTurkish: 0,
            totalRussian: 0, totalTurkish: 0
        });

        return {
            startDate,
            endDate,
            organizations,
            grandTotal,
            totalOrders: grandTotal.total,
            meta: {
                generatedAt: new Date().toISOString(),
                period: { startDate, endDate },
                filters: {
                    organizationIds
                }
            }
        };
    }
}

export const reportService = new ReportService();
