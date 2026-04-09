import { Express } from 'express';
import { storage } from '../storage';
import { orderService } from '../services/order.service';
import { reportService } from '../services/report.service';
import { logAuditAction } from '../utils/auditLogger';
import { requireAuth } from '../middleware/auth.middleware';
import { requirePermission } from '../middleware/role.middleware';


/**
 * Admin routes
 * Handles administrative functions: orders, reports, QR codes
 */
export function registerAdminRoutes(app: Express) {

    // ============================================================================
    // ORDER MANAGEMENT
    // ============================================================================

    /**
     * GET /api/admin/orders
     * Get all orders with details
     */
    app.get('/api/admin/orders', requireAuth, requirePermission('orders'), async (req, res) => {
        try {
            const enrichedOrders = await orderService.getAllOrders();
            res.json(enrichedOrders);
        } catch (error) {
            console.error("Get admin orders error:", error);
            res.status(500).json({ message: "Ошибка получения заказов" });
        }
    });

    /**
     * PUT /api/admin/orders/:id/status
     * Update order status
     */
    app.put('/api/admin/orders/:id/status', requireAuth, requirePermission('orders'), async (req, res) => {
        try {
            const orderId = parseInt(req.params.id);
            const { status } = req.body;

            if (isNaN(orderId)) {
                return res.status(400).json({ message: "Некорректный ID заказа" });
            }

            if (!status) {
                return res.status(400).json({ message: "Статус заказа обязателен" });
            }

            const result = await orderService.updateOrderStatus(orderId, status);

            if (!result.success) {
                return res.status(400).json({ message: result.message });
            }

            res.json(result.order);
        } catch (error) {
            console.error("Update order status error:", error);
            res.status(500).json({ message: "Ошибка обновления статуса заказа" });
        }
    });

    // ============================================================================
    // REPORTS
    // ============================================================================

    /**
     * POST /api/admin/reports/generate
     * Generate detailed report
     */
    app.post('/api/admin/reports/generate', requireAuth, requirePermission('reports'), async (req, res) => {
        try {
            const { startDate, endDate, organizationIds, pickupLocationIds, mealTypes, reportType } = req.body;

            if (!startDate || !endDate) {
                return res.status(400).json({ message: "Необходимо указать период" });
            }

            const reportData = await reportService.getAdminDetailed({
                startDate,
                endDate,
                organizationIds,
                pickupLocationIds,
                mealTypes,
                reportType
            });

            res.json(reportData);
        } catch (error) {
            console.error("Generate report error:", error);
            res.status(500).json({ message: "Ошибка генерации отчета" });
        }
    });

    /**
     * POST /api/admin/reports/summary
     * Generate summary report
     */
    app.post('/api/admin/reports/summary', requireAuth, requirePermission('reports'), async (req, res) => {
        try {
            const { startDate, endDate, organizationIds, locationIds, mealTypes } = req.body;

            if (!startDate || !endDate) {
                return res.status(400).json({ message: "Необходимо указать период" });
            }

            const summary = await reportService.getAdminSummary({
                startDate,
                endDate,
                organizationIds,
                pickupLocationIds: locationIds, // Frontend names it locationIds
                mealTypes
            });

            res.json(summary);
        } catch (error) {
            console.error("Generate summary report error:", error);
            res.status(500).json({ message: "Ошибка генерации сводного отчета" });
        }
    });

    // ============================================================================
    // QR CODES
    // ============================================================================

    /**
     * POST /api/admin/generate-qr-codes
     * Generate QR codes for all users without one
     */
    app.post("/api/admin/generate-qr-codes", requireAuth, requirePermission('users'), async (req, res) => {
        try {
            const users = await storage.getAllUsers();
            let updatedCount = 0;
            const { generateEmployeeQRCode } = await import('../utils/qrCode');

            for (const user of users) {
                if (!user.qrCode && user.fullName && user.employeeId && user.organizationId) {
                    const organization = await storage.getOrganizationById(user.organizationId);
                    if (organization) {
                        const qrCode = await generateEmployeeQRCode({
                            fullName: user.fullName,
                            employeeId: user.employeeId,
                            organization: organization.name
                        });
                        await storage.updateUser(user.id, { qrCode });
                        updatedCount++;
                    }
                }
            }

            res.json({ message: `Сгенерировано QR-кодов: ${updatedCount}` });
        } catch (error) {
            console.error("Error generating QR codes:", error);
            res.status(500).json({ message: "Ошибка генерации QR-кодов" });
        }
    });

    /**
     * POST /api/admin/users/batch-qr-codes
     * Generate QR codes for specific users
     */
    app.post("/api/admin/users/batch-qr-codes", requireAuth, requirePermission('users'), async (req, res) => {
        try {
            const { userIds, qrSize } = req.body;

            if (!Array.isArray(userIds) || userIds.length === 0) {
                return res.status(400).json({ message: "Не выбраны пользователи" });
            }

            let updatedCount = 0;
            const qrCodes: any[] = [];
            const { generateEmployeeQRCode } = await import('../utils/qrCode');

            for (const userId of userIds) {
                const user = await storage.getUser(userId);
                if (user && user.fullName && user.employeeId && user.organizationId) {
                    const organization = await storage.getOrganizationById(user.organizationId);
                    if (organization) {
                        const qrCode = await generateEmployeeQRCode({
                            fullName: user.fullName,
                            employeeId: user.employeeId,
                            organization: organization.name
                        }, qrSize || 300);

                        await storage.updateUser(user.id, { qrCode }); // Update in DB as well

                        qrCodes.push({
                            userId: user.id,
                            fullName: user.fullName,
                            employeeId: user.employeeId,
                            organization: organization.name,
                            qrCode: qrCode
                        });

                        updatedCount++;
                    }
                }
            }

            res.json({ qrCodes, message: `Сгенерировано QR-кодов: ${updatedCount}` });
        } catch (error) {
            console.error("Error generating batch QR codes:", error);
            res.status(500).json({ message: "Ошибка генерации QR-кодов" });
        }
    });
}
