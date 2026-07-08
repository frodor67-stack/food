import { Express } from 'express';
import { reportService } from '../services/report.service';
import { storage } from '../storage';

/**
 * Accountant routes
 * Handles accountant-specific reporting
 */
export function registerAccountantRoutes(app: Express) {

    /**
     * POST /api/accountant/reports/organization-summary
     * Get organization summary for accountant
     */
    app.post("/api/accountant/reports/organization-summary", async (req, res) => {
        try {
            const userId = req.headers['x-user-id'];
            const userRole = req.headers['x-user-role'];

            if (!userId || (userRole !== 'accountant' && userRole !== 'admin' && userRole !== 'superadmin')) {
                return res.status(403).json({ message: "Доступ запрещен" });
            }

            const user = await storage.getUser(parseInt(userId as string));
            if (!user) {
                return res.status(401).json({ message: "Пользователь не найден" });
            }

            const { startDate, endDate, organizationIds } = req.body;

            if (!startDate || !endDate) {
                return res.status(400).json({ message: "Необходимо указать период" });
            }

            // For accountant, we should RESTRICT to allowedOrganizationIds if any
            let effectiveOrgIds = organizationIds;
            if (user.role === 'accountant' && user.allowedOrganizationIds && user.allowedOrganizationIds.length > 0) {
                if (organizationIds && organizationIds.length > 0) {
                    // Filter requested IDs to only those allowed
                    effectiveOrgIds = organizationIds.filter((id: number) => user.allowedOrganizationIds!.includes(id));
                } else {
                    // If none requested, use all allowed
                    effectiveOrgIds = user.allowedOrganizationIds;
                }
            }

            const report = await reportService.getOrganizationSummary({
                startDate,
                endDate,
                organizationIds: effectiveOrgIds
            });

            res.json(report);
        } catch (error) {
            console.error("Accountant organization summary error:", error);
            res.status(500).json({ message: "Ошибка получения отчета по организациям" });
        }
    });
}
