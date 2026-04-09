import { Express } from 'express';
import { storage } from '../storage';

/**
 * Audit routes
 * Handles audit log viewing
 */
export function registerAuditRoutes(app: Express) {

    /**
     * GET /api/superadmin/audit-logs
     * Get audit logs with filtering
     */
    app.get("/api/superadmin/audit-logs", async (req, res) => {
        try {
            const userId = req.headers['x-user-id'];
            const userRole = req.headers['x-user-role'];

            if (!userId || userRole !== 'superadmin') {
                return res.status(403).json({ message: "Доступ запрещен. Требуется роль СуперАдмина" });
            }

            const { startDate, endDate, action, entityType, userId: filterUserId } = req.query;

            const filters: any = {};
            if (startDate) filters.startDate = new Date(startDate as string);
            if (endDate) filters.endDate = new Date(endDate as string);
            if (action) filters.action = action as string;
            if (entityType) filters.entityType = entityType as string;
            if (filterUserId) filters.userId = parseInt(filterUserId as string);

            const result = await storage.getAuditLogs(filters);
            res.json(result);
        } catch (error) {
            console.error("Get audit logs error:", error);
            res.status(500).json({ message: "Ошибка получения логов аудита" });
        }
    });
}
