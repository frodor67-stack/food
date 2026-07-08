import { Express } from 'express';
import { orderService } from '../services/order.service';
import { storage } from '../storage'; // Still needed for middleware-like checks if any
import { logAuditAction } from '../utils/auditLogger';

/**
 * Order routes
 * Handles order creation, retrieval, and management
 */
export function registerOrderRoutes(app: Express) {

    // ============================================================================
    // MENU & PREFERENCES
    // ============================================================================

    /**
     * GET /api/menu
     * Get all menu items
     */
    app.get("/api/menu", async (req, res) => {
        try {
            const menuItems = await orderService.getMenu();
            res.json(menuItems);
        } catch (error) {
            res.status(500).json({ message: "Ошибка получения меню" });
        }
    });

    /**
     * POST /api/user/preferred-menu
     * Save user's preferred menu language
     */
    app.post("/api/user/preferred-menu", async (req, res) => {
        try {
            const userId = req.headers['x-user-id'];
            const { preferredMenu } = req.body;

            if (!userId) {
                return res.status(401).json({ message: "Не авторизован" });
            }

            await orderService.savePreferredMenu(Number(userId), preferredMenu);
            res.json({ message: "Предпочтение сохранено" });
        } catch (error: any) {
            console.error("Error saving preferred menu:", error);
            res.status(500).json({ message: error.message || "Ошибка сохранения предпочтения" });
        }
    });

    // ============================================================================
    // ORDER MANAGEMENT
    // ============================================================================

    /**
     * POST /api/orders
     * Create a new order
     */
    app.post("/api/orders", async (req, res) => {
        try {
            const { userId, mealType, menuLanguage, pickupLocationId, date, notes } = req.body;

            if (!userId || !mealType || !pickupLocationId || !date) {
                return res.status(400).json({ message: "Все поля обязательны" });
            }

            const result = await orderService.createOrder({
                userId,
                mealType,
                menuLanguage,
                pickupLocationId,
                date,
                notes
            });

            if (!result.success) {
                return res.status(400).json({ message: result.message });
            }

            await logAuditAction(req, {
                userId,
                action: "create_order",
                entityType: "order",
                entityId: result.order!.id,
                details: { mealType, pickupLocationId, date },
            });

            res.json({ message: result.message, orderId: result.order!.id });
        } catch (error) {
            console.error("Order creation error:", error);
            res.status(500).json({ message: "Ошибка создания заказа" });
        }
    });

    /**
     * GET /api/orders/:userId
     * Get orders for a specific user
     */
    app.get("/api/orders/:userId", async (req, res) => {
        try {
            const userId = parseInt(req.params.userId);
            const orders = await orderService.getUserOrders(userId);
            res.json(orders);
        } catch (error) {
            res.status(500).json({ message: "Ошибка получения заказов" });
        }
    });

    /**
     * PATCH /api/orders/:orderId/pickup-location
     * Update pickup location for an order
     */
    app.patch("/api/orders/:orderId/pickup-location", async (req, res) => {
        try {
            const orderId = parseInt(req.params.orderId);
            const { pickupLocationId } = req.body;

            if (!pickupLocationId) {
                return res.status(400).json({ message: "Место выдачи обязательно" });
            }

            const result = await orderService.updatePickupLocation(orderId, pickupLocationId);

            if (!result.success) {
                return res.status(400).json({ message: result.message });
            }

            res.json({ message: result.message, order: result.order });
        } catch (error) {
            console.error("Update pickup location error:", error);
            res.status(500).json({ message: "Ошибка обновления места выдачи" });
        }
    });

    /**
     * DELETE /api/orders/:orderId
     * Delete an order
     */
    app.delete("/api/orders/:orderId", async (req, res) => {
        try {
            const orderId = parseInt(req.params.orderId);
            const userId = req.headers['x-user-id'];

            if (!userId) {
                return res.status(401).json({ message: "Требуется авторизация" });
            }

            // Get current user to check role
            const currentUser = await storage.getUser(parseInt(userId as string));
            if (!currentUser) {
                return res.status(401).json({ message: "Пользователь не найден" });
            }

            const isAdmin = currentUser.role === 'admin' || currentUser.role === 'superadmin';

            const result = await orderService.deleteOrder(orderId, currentUser.id, isAdmin);

            if (!result.success) {
                // Determine status code based on message (simplified)
                const status = result.message?.includes("Недостаточно прав") ? 403 : 400;
                return res.status(status).json({ message: result.message });
            }

            await logAuditAction(req, {
                userId: currentUser.id,
                action: "delete_order",
                entityType: "order",
                entityId: orderId,
            });

            res.json({ message: result.message });
        } catch (error) {
            console.error("Order deletion error:", error);
            res.status(500).json({ message: "Ошибка удаления заказа" });
        }
    });
}
