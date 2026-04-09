import { Express } from 'express';
import { storage } from '../storage';
import { orderService } from '../services/order.service';
import { reportService } from '../services/report.service';
import { logAuditAction } from '../utils/auditLogger';

/**
 * Operator routes
 * Handles operator specific functionality: order management, reports, profile
 */
export function registerOperatorRoutes(app: Express) {

    // ============================================================================
    // PROFILE & SETTINGS
    // ============================================================================

    /**
     * PUT /api/operator/profile
     * Update operator profile (pickup location)
     */
    app.put("/api/operator/profile", async (req, res) => {
        try {
            const userId = req.headers['x-user-id'];
            const userRole = req.headers['x-user-role'];

            if (!userId || userRole !== 'operator') {
                return res.status(403).json({ message: "Доступ запрещен. Требуется роль оператора" });
            }

            const { pickupLocationId } = req.body;

            if (pickupLocationId === null || pickupLocationId === undefined) {
                return res.status(400).json({ message: "Требуется указать точку выдачи" });
            }

            // Update operator pickup location
            const updatedUser = await storage.updateUser(parseInt(userId as string), {
                pickupLocationId: parseInt(pickupLocationId)
            });

            // Get new pickup location info
            let pickupLocation = null;
            if (updatedUser.pickupLocationId !== null) {
                const location = await storage.getPickupLocationById(updatedUser.pickupLocationId);
                if (location) {
                    pickupLocation = location.name;
                }
            }

            res.json({
                message: "Профиль обновлен успешно",
                user: {
                    id: updatedUser.id,
                    username: updatedUser.username,
                    role: updatedUser.role,
                    organizationId: updatedUser.organizationId,
                    pickupLocationId: updatedUser.pickupLocationId,
                    pickupLocation: pickupLocation,
                    fullName: updatedUser.fullName,
                    allowedMealTypes: updatedUser.allowedMealTypes || [],
                    allowedLocationIds: updatedUser.allowedLocationIds || []
                }
            });
        } catch (error) {
            console.error("Error updating operator profile:", error);
            res.status(500).json({ message: "Ошибка обновления профиля" });
        }
    });

    /**
     * PUT /api/operator/update-meal-types
     * Update allowed meal types for operator
     */
    app.put("/api/operator/update-meal-types", async (req, res) => {
        try {
            const userId = req.headers['x-user-id'];
            const userRole = req.headers['x-user-role'];

            if (!userId || userRole !== 'operator') {
                return res.status(403).json({ message: "Доступ запрещен. Требуется роль оператора" });
            }

            const { allowedMealTypes } = req.body;

            if (!allowedMealTypes || !Array.isArray(allowedMealTypes)) {
                return res.status(400).json({ message: "Требуется массив разрешенных периодов выдачи" });
            }

            if (allowedMealTypes.length === 0) {
                return res.status(400).json({ message: "Необходимо выбрать хотя бы один период выдачи" });
            }

            // Validate meal types
            const validMealTypes = ['breakfast', 'lunch', 'dinner', 'night'];
            const invalidTypes = allowedMealTypes.filter(type => !validMealTypes.includes(type));
            if (invalidTypes.length > 0) {
                return res.status(400).json({ message: "Некорректные типы периодов выдачи" });
            }

            // Update operator allowed meal types
            const updatedUser = await storage.updateUser(parseInt(userId as string), {
                allowedMealTypes
            });

            // Get pickup location info
            let pickupLocation = null;
            if (updatedUser.pickupLocationId !== null) {
                const location = await storage.getPickupLocationById(updatedUser.pickupLocationId);
                if (location) {
                    pickupLocation = location.name;
                }
            }

            res.json({
                message: "Периоды выдачи обновлены успешно",
                user: {
                    id: updatedUser.id,
                    username: updatedUser.username,
                    role: updatedUser.role,
                    organizationId: updatedUser.organizationId,
                    pickupLocationId: updatedUser.pickupLocationId,
                    pickupLocation: pickupLocation,
                    fullName: updatedUser.fullName,
                    allowedMealTypes: updatedUser.allowedMealTypes,
                    allowedLocationIds: updatedUser.allowedLocationIds || []
                }
            });
        } catch (error) {
            console.error("Error updating operator meal types:", error);
            res.status(500).json({ message: "Ошибка обновления периодов выдачи" });
        }
    });

    // ============================================================================
    // ORDER MANAGEMENT
    // ============================================================================

    /**
     * GET /api/operator/orders
     * Get orders for operator based on filters
     */
    app.get("/api/operator/orders", async (req, res) => {
        try {
            const userId = req.headers['x-user-id'];
            const userRole = req.headers['x-user-role'];
            const { pickupLocationId, status } = req.query;

            if (!userId || userRole !== 'operator') {
                return res.status(403).json({ message: "Доступ запрещен. Требуется роль оператора" });
            }

            if (!pickupLocationId) {
                return res.status(400).json({ message: "Требуется указать точку выдачи" });
            }

            // Get operator info
            const operator = await storage.getUser(parseInt(userId as string));
            if (!operator) {
                return res.status(404).json({ message: "Оператор не найден" });
            }

            // Check location permissions
            const requestedPickupLocationId = parseInt(pickupLocationId as string);
            const allowedLocationIds = operator.allowedLocationIds || [];

            if (allowedLocationIds.length > 0) {
                const pickupLocation = await storage.getPickupLocationById(requestedPickupLocationId);
                if (!pickupLocation) {
                    return res.status(404).json({ message: "Место выдачи не найдено" });
                }

                if (pickupLocation.locationId && !allowedLocationIds.includes(pickupLocation.locationId)) {
                    return res.status(403).json({
                        message: "Доступ запрещен. У вас нет прав на работу с этим местом выдачи"
                    });
                }
            }

            // Get today's date
            const today = new Date();
            const currentDate = today.toISOString().split('T')[0];

            // Get allowed meal types
            const allowedMealTypes = operator.allowedMealTypes && operator.allowedMealTypes.length > 0
                ? operator.allowedMealTypes
                : ['breakfast', 'lunch', 'dinner', 'night'];

            // Get orders
            const allOrders = await storage.getAllOrders();
            const orders = allOrders.filter(order =>
                order.pickupLocationId === requestedPickupLocationId &&
                order.date === currentDate
            );

            // Filter orders
            const filteredOrders = orders.filter(order => {
                // Filter by meal type
                if (!allowedMealTypes.includes(order.mealType)) {
                    return false;
                }

                // Filter by status if provided
                if (status && order.status !== status) {
                    return false;
                }

                return true;
            });

            // Enrich with user info
            const enrichedOrders = await Promise.all(
                filteredOrders.map(async (order) => {
                    const user = await storage.getUser(order.userId);
                    const organization = user?.organizationId
                        ? await storage.getOrganizationById(user.organizationId)
                        : null;

                    return {
                        ...order,
                        userFullName: user?.fullName || 'Unknown',
                        userEmployeeId: user?.employeeId || 'Unknown',
                        organizationName: organization?.name || 'Unknown',
                        organizationCode: organization?.code || 'Unknown'
                    };
                })
            );

            res.json(enrichedOrders);
        } catch (error) {
            console.error("Operator orders error:", error);
            res.status(500).json({ message: "Ошибка получения заказов" });
        }
    });

    /**
     * GET /api/operator/employee-orders/:employeeId
     * Search orders by employee ID
     */
    app.get("/api/operator/employee-orders/:employeeId", async (req, res) => {
        try {
            const userId = req.headers['x-user-id'];
            const userRole = req.headers['x-user-role'];
            const { employeeId } = req.params;
            const { pickupLocationId } = req.query;

            console.log(`[OPERATOR SEARCH] Searching for employee: "${employeeId}", pickupLocationId: ${pickupLocationId}`);

            if (!userId || userRole !== 'operator') {
                return res.status(403).json({ message: "Доступ запрещен. Требуется роль оператора" });
            }

            if (!employeeId || !pickupLocationId) {
                return res.status(400).json({ message: "Требуется ID сотрудника и точка выдачи" });
            }

            // Get operator info
            const operator = await storage.getUser(parseInt(userId as string));
            if (!operator) {
                return res.status(404).json({ message: "Оператор не найден" });
            }

            // Check location permissions
            const requestedPickupLocationId = parseInt(pickupLocationId as string);
            const allowedLocationIds = operator.allowedLocationIds || [];

            if (allowedLocationIds.length > 0) {
                const pickupLocation = await storage.getPickupLocationById(requestedPickupLocationId);
                if (!pickupLocation) {
                    return res.status(404).json({ message: "Место выдачи не найдено" });
                }

                if (pickupLocation.locationId && !allowedLocationIds.includes(pickupLocation.locationId)) {
                    return res.status(403).json({
                        message: "Доступ запрещен. У вас нет прав на работу с этим местом выдачи"
                    });
                }
            }

            // Normalize employeeId (remove leading zeros)
            const normalizedEmployeeId = employeeId.replace(/^0+/, '') || employeeId;
            console.log(`[OPERATOR SEARCH] Original: "${employeeId}", Normalized: "${normalizedEmployeeId}"`);

            // Try to find user by original ID first, then by normalized if different
            let user = await storage.getUserByEmployeeId(employeeId);

            if (!user && normalizedEmployeeId !== employeeId) {
                console.log(`[OPERATOR SEARCH] Not found by "${employeeId}", trying normalized: "${normalizedEmployeeId}"`);
                user = await storage.getUserByEmployeeId(normalizedEmployeeId);
            }

            console.log(`[OPERATOR SEARCH] User found:`, user ? `ID=${user.id}, name="${user.fullName}"` : 'NOT FOUND');

            if (!user) {
                return res.status(404).json({ message: "Сотрудник не найден" });
            }

            // Get today's date
            const today = new Date();
            const currentDate = today.toISOString().split('T')[0];

            // Get allowed meal types
            const allowedMealTypes = operator.allowedMealTypes && operator.allowedMealTypes.length > 0
                ? operator.allowedMealTypes
                : ['breakfast', 'lunch', 'dinner', 'night'];

            // Get orders for this user for today at this location
            const orders = await storage.getUserOrders(user.id);

            const todayOrders = orders.filter(order =>
                order.date === currentDate &&
                order.pickupLocationId === requestedPickupLocationId &&
                allowedMealTypes.includes(order.mealType)
            );

            // Enrich with organization info
            const organization = user.organizationId
                ? await storage.getOrganizationById(user.organizationId)
                : null;

            const enrichedOrders = todayOrders.map(order => ({
                ...order,
                userFullName: user!.fullName,
                userEmployeeId: user!.employeeId,
                organizationName: organization?.name || 'Unknown',
                organizationCode: organization?.code || 'Unknown'
            }));

            res.json({
                employee: {
                    fullName: user!.fullName,
                    employeeId: user!.employeeId,
                    qrCode: user!.qrCode,
                    preferredMenu: user!.preferredMenu
                },
                orders: enrichedOrders
            });
        } catch (error) {
            console.error("Operator employee search error:", error);
            res.status(500).json({ message: "Ошибка поиска заказов сотрудника" });
        }
    });

    /**
     * POST /api/operator/issue-order/:orderId
     * Issue an order (mark as picked up)
     */
    app.post("/api/operator/issue-order/:orderId", async (req, res) => {
        try {
            const orderId = parseInt(req.params.orderId);
            const operatorId = parseInt(req.headers['x-user-id'] as string);

            const result = await orderService.completeOrder(orderId, operatorId);

            if (!result.success) {
                return res.status(400).json({ message: result.message });
            }

            await logAuditAction(req, {
                userId: operatorId,
                action: "issue_order",
                entityType: "order",
                entityId: orderId,
                details: { orderUserId: result.order!.userId, mealType: result.order!.mealType },
            });

            res.json({
                message: result.message,
                order: result.order
            });
        } catch (error) {
            console.error("Issue order error:", error);
            res.status(500).json({ message: "Ошибка выдачи заказа" });
        }
    });

    // ============================================================================
    // REPORTS
    // ============================================================================

    /**
     * POST /api/operator/reports/summary
     * Get summary report for operator
     */
    app.post("/api/operator/reports/summary", async (req, res) => {
        try {
            const userId = req.headers['x-user-id'];
            const userRole = req.headers['x-user-role'];

            if (!userId || userRole !== 'operator') {
                return res.status(403).json({ message: "Доступ запрещен" });
            }

            const { startDate, endDate } = req.body;
            if (!startDate || !endDate) {
                return res.status(400).json({ message: "Укажите период" });
            }

            const summary = await reportService.getOperatorSummary({
                operatorId: parseInt(userId as string),
                startDate,
                endDate
            });

            res.json(summary);
        } catch (error) {
            console.error("Operator summary report error:", error);
            res.status(500).json({ message: "Ошибка получения сводного отчета" });
        }
    });

    /**
     * POST /api/operator/reports/detailed
     * Get detailed report for operator
     */
    app.post("/api/operator/reports/detailed", async (req, res) => {
        try {
            const userId = req.headers['x-user-id'];
            const userRole = req.headers['x-user-role'];

            if (!userId || userRole !== 'operator') {
                return res.status(403).json({ message: "Доступ запрещен" });
            }

            const { startDate, endDate, pickupLocationId, mealType } = req.body;
            if (!startDate || !endDate) {
                return res.status(400).json({ message: "Укажите период" });
            }

            const report = await reportService.getAdminDetailed({
                startDate,
                endDate,
                pickupLocationIds: pickupLocationId ? [parseInt(pickupLocationId)] : undefined,
                mealTypes: mealType ? [mealType] : undefined
            });

            res.json(report);
        } catch (error) {
            console.error("Operator detailed report error:", error);
            res.status(500).json({ message: "Ошибка получения детального отчета" });
        }
    });

    /**
     * POST /api/operator/reports/organization-summary
     * Get organization summary for operator
     */
    app.post("/api/operator/reports/organization-summary", async (req, res) => {
        try {
            const userId = req.headers['x-user-id'];
            const userRole = req.headers['x-user-role'];

            if (!userId || userRole !== 'operator') {
                return res.status(403).json({ message: "Доступ запрещен" });
            }

            const { startDate, endDate } = req.body;
            if (!startDate || !endDate) {
                return res.status(400).json({ message: "Укажите период" });
            }

            const report = await reportService.getOrganizationSummary({
                startDate,
                endDate
            });

            res.json(report);
        } catch (error) {
            console.error("Operator organization summary error:", error);
            res.status(500).json({ message: "Ошибка получения отчета по организациям" });
        }
    });
}
