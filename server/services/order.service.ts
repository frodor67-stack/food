import { storage } from '../storage';
import type { Order, InsertOrder, OrderWithLocation } from '@shared/schema';

export interface CreateOrderData {
    userId: number;
    mealType: string;
    menuLanguage?: string;
    pickupLocationId: number;
    date: string;
    notes?: string;
}

export interface OrderServiceResult {
    success: boolean;
    message?: string;
    order?: Order;
}

/**
 * Order Service
 * Handles order management business logic
 */
export class OrderService {

    /**
     * Get all menu items
     */
    async getMenu() {
        return await storage.getAllMenuItems();
    }

    /**
     * Save user's preferred menu language
     */
    async savePreferredMenu(userId: number, preferredMenu: string) {
        if (!['russian', 'turkish'].includes(preferredMenu)) {
            throw new Error("Некорректное значение меню");
        }

        const user = await storage.getUser(userId);
        if (!user) {
            throw new Error("Пользователь не найден");
        }

        return await storage.updateUser(userId, { preferredMenu });
    }

    /**
     * Create a new order
     */
    async createOrder(data: CreateOrderData): Promise<OrderServiceResult> {
        const { userId, mealType, menuLanguage, pickupLocationId, date, notes } = data;

        // Check time restriction
        const timeCheck = this.checkTimeRestriction(date, "создать");
        if (!timeCheck.allowed) {
            return { success: false, message: timeCheck.message };
        }

        // Check for duplicate order
        const existingOrder = await storage.checkDuplicateOrder(userId, date, mealType);
        if (existingOrder) {
            return {
                success: false,
                message: "Вы уже создали заказ на этот день и тип питания. Дублирование заказов не допускается."
            };
        }

        const order = await storage.createOrder({
            userId,
            mealType,
            menuLanguage: menuLanguage || 'russian',
            pickupLocationId,
            date,
            status: "confirmed",
            totalAmount: "0",
            deliveryTime: new Date(date),
            notes: notes || null
        });

        return { success: true, message: "Заказ создан", order };
    }

    /**
     * Get orders for a specific user
     */
    async getUserOrders(userId: number): Promise<OrderWithLocation[]> {
        return await storage.getUserOrders(userId);
    }

    /**
     * Update pickup location for an order
     */
    async updatePickupLocation(orderId: number, pickupLocationId: number): Promise<OrderServiceResult> {
        // Check if pickup location exists
        const pickupLocation = await storage.getPickupLocationById(pickupLocationId);
        if (!pickupLocation) {
            return { success: false, message: "Указанное место выдачи не найдено" };
        }

        // Get order to check constraints
        const order = await storage.getOrderById(orderId);
        if (!order) {
            return { success: false, message: "Заказ не найден" };
        }

        // Check time constraints
        const timeCheck = this.checkTimeRestriction(order.date, "изменить место выдачи для");
        if (!timeCheck.allowed) {
            return { success: false, message: timeCheck.message };
        }

        // Update pickup location
        const updatedOrder = await storage.updateOrderPickupLocation(orderId, pickupLocationId);
        return { success: true, message: "Место выдачи обновлено", order: updatedOrder };
    }

    /**
     * Delete an order
     */
    async deleteOrder(orderId: number, userId: number, isAdmin: boolean): Promise<OrderServiceResult> {
        // Get order to check
        const order = await storage.getOrderById(orderId);
        if (!order) {
            return { success: false, message: "Заказ не найден" };
        }

        // Cannot delete picked up orders
        if (order.status === 'picked_up') {
            return { success: false, message: "Нельзя удалить уже выданный заказ" };
        }

        // Check permissions
        const isOwner = order.userId === userId;

        if (!isAdmin && !isOwner) {
            return { success: false, message: "Недостаточно прав для удаления этого заказа" };
        }

        // Users can only delete their confirmed orders
        if (!isAdmin && order.status !== 'confirmed') {
            return { success: false, message: "Можно удалять только подтвержденные заказы" };
        }

        // Check time constraints for users
        if (!isAdmin) {
            const timeCheck = this.checkTimeRestriction(order.date, "удалить");
            if (!timeCheck.allowed) {
                return { success: false, message: timeCheck.message };
            }
        }

        await storage.deleteOrder(orderId);
        return { success: true, message: "Заказ удален" };
    }

    /**
     * Complete (pickup) an order
     */
    async completeOrder(orderId: number, operatorId: number): Promise<OrderServiceResult> {
        // Get order
        const order = await storage.getOrderById(orderId);
        if (!order) {
            return { success: false, message: "Заказ не найден" };
        }

        // Check if already picked up
        if (order.status === 'picked_up') {
            return { success: false, message: "Заказ уже выдан" };
        }

        // Get operator
        const operator = await storage.getUser(operatorId);
        if (!operator || operator.role !== 'operator') {
            return { success: false, message: "Оператор не найден или нет прав" };
        }

        // Check operator location permission
        // If operator has specific allowed locations, check if order location is in the list
        // Or if operator is assigned to a specific location (legacy support)
        const allowedLocationIds = operator.allowedLocationIds || [];

        let hasPermission = false;

        // 1. Check direct assignment to pickup location
        if (operator.pickupLocationId && operator.pickupLocationId === order.pickupLocationId) {
            hasPermission = true;
        }

        // 2. Check allowed locations (parent locations)
        if (!hasPermission && allowedLocationIds.length > 0) {
            // We need to get the pickup location details to find its parent locationId
            const pickupLocation = await storage.getPickupLocationById(order.pickupLocationId);

            if (pickupLocation && pickupLocation.locationId) {
                if (allowedLocationIds.includes(pickupLocation.locationId)) {
                    hasPermission = true;
                }
            }
        }

        // If no restrictions are set (admin/superadmin usually, but for operator role usually strictly defined), 
        // we might want to default to false if no locations are assigned, or true?
        // Existing logic implied if allowedLocationIds > 0 then check. 
        // If allowedLocationIds was empty and pickupLocationId was set, it added it.
        // Let's stick closer to previous logic's intent but fixed:
        // if restrictions exist (either specific pickup or allowed parents), we MUST match one.

        const hasRestrictions = (operator.pickupLocationId !== null) || (allowedLocationIds.length > 0);

        if (hasRestrictions && !hasPermission) {
            return { success: false, message: "Этот заказ относится к другой точке выдачи" };
        }

        // Check operator meal type permission
        const allowedMealTypes = operator.allowedMealTypes || [];
        if (allowedMealTypes.length > 0 && !allowedMealTypes.includes(order.mealType)) {
            return { success: false, message: "У вас нет прав на выдачу этого типа питания" };
        }

        // Check date restriction - can only pickup on the delivery date
        const orderDate = new Date(order.date);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        orderDate.setHours(0, 0, 0, 0);

        if (orderDate.getTime() !== today.getTime()) {
            return { success: false, message: "Заказ можно выдать только в день доставки" };
        }

        // Update order status
        const updatedOrder = await storage.updateOrderStatus(orderId, 'picked_up');
        return { success: true, message: "Заказ успешно выдан", order: updatedOrder };
    }

    /**
     * Helper to check time restrictions (8:00 AM cutoff)
     */
    private checkTimeRestriction(dateStr: string, action: string): { allowed: boolean; message?: string } {
        const orderDate = new Date(dateStr);
        // Устанавливаем время на начало дня заказа для корректного сравнения
        orderDate.setHours(0, 0, 0, 0);

        const now = new Date();

        // 1. Нельзя заказывать на сегодня и на прошедшие дни
        // Для заказа на "сегодня" дедлайн был вчера в 22:00, поэтому заказ на сегодня всегда недоступен
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (orderDate.getTime() <= today.getTime()) {
            return {
                allowed: false,
                message: `Заказ или ${action} заказа на текущую и прошедшие даты невозможен. Дедлайн был в 22:00 предыдущего дня.`
            };
        }

        // 2. Для будущих дней проверяем дедлайн (22:00 предыдущего дня)
        // Дедлайн для даты заказа orderDate - это (orderDate - 1 день) в 22:00
        const deadline = new Date(orderDate);
        deadline.setDate(deadline.getDate() - 1);
        deadline.setHours(22, 0, 0, 0);

        if (now.getTime() > deadline.getTime()) {
            return {
                allowed: false,
                message: `Время заказа истекло. Заказ на ${dateStr} возможен только до 22:00 предыдущего дня.`
            };
        }

        return { allowed: true };
    }
    /**
     * Get all orders enriched with user and organization info
     */
    async getAllOrders() {
        const orders = await storage.getAllOrders();

        // Enrich orders with user and organization info
        const enrichedOrders = await Promise.all(
            orders.map(async (order) => {
                const user = await storage.getUser(order.userId);
                const organization = user?.organizationId
                    ? await storage.getOrganizationById(user.organizationId)
                    : null;

                return {
                    ...order,
                    user: user ? {
                        fullName: user.fullName,
                        employeeId: user.employeeId,
                    } : null,
                    organization: organization ? {
                        name: organization.name,
                        code: organization.code,
                    } : null,
                };
            })
        );

        return enrichedOrders;
    }

    /**
     * Update order status (admin only)
     */
    async updateOrderStatus(orderId: number, status: string): Promise<OrderServiceResult> {
        const validStatuses = ['confirmed', 'picked_up'];
        if (!validStatuses.includes(status)) {
            return { success: false, message: "Некорректный статус заказа. Доступны: Подтвержден, Выдан" };
        }

        const order = await storage.updateOrderStatus(orderId, status);
        return { success: true, message: "Статус обновлен", order };
    }
}

export const orderService = new OrderService();
