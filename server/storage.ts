import {
  users, organizations, locations, menuItems, orders, orderItems, pickupLocations, smtpSettings, emailRecipients, auditLogs,
  type User, type InsertUser, type Organization, type InsertOrganization,
  type Location, type InsertLocation,
  type MenuItem, type InsertMenuItem, type Order, type InsertOrder,
  type OrderItem, type InsertOrderItem, type PickupLocation, type InsertPickupLocation,
  type OrderWithLocation, type SmtpSettings, type InsertSmtpSettings,
  type EmailRecipient, type InsertEmailRecipient, type AuditLog, type InsertAuditLog,
  systemSettings, type SystemSettings, type InsertSystemSettings
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, gte, lte, count, or } from "drizzle-orm";

export function getCurrentMealType(): string {
  const now = new Date();
  const hours = now.getHours();

  if (hours >= 7 && hours < 11) {
    return 'breakfast';
  } else if (hours >= 11 && hours < 17) {
    return 'lunch';
  } else if (hours >= 17 && hours < 22) {
    return 'dinner';
  } else {
    return 'night';
  }
}

export function getTodayDate(): string {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export interface IStorage {
  // Users
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmployeeId(employeeId: string): Promise<User | undefined>;
  getUserByEmployeeCode(employeeCode: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, userData: Partial<InsertUser>): Promise<User>;
  deleteUser(id: number): Promise<void>;
  deleteUserWithOrders(id: number): Promise<void>;
  hasUserOrders(userId: number): Promise<boolean>;
  deleteAllEmployees(): Promise<number>;
  getAllUsers(): Promise<User[]>;

  // Organizations
  getAllOrganizations(): Promise<Organization[]>;
  getOrganizationById(id: number): Promise<Organization | undefined>;
  getOrganizationByName(name: string): Promise<Organization | undefined>;
  createOrganization(org: InsertOrganization): Promise<Organization>;
  updateOrganization(id: number, org: Partial<InsertOrganization>): Promise<Organization>;
  deleteOrganization(id: number): Promise<void>;

  // Locations
  getAllLocations(): Promise<Location[]>;
  getLocationById(id: number): Promise<Location | undefined>;
  createLocation(location: InsertLocation): Promise<Location>;
  updateLocation(id: number, location: Partial<InsertLocation>): Promise<Location>;
  deleteLocation(id: number): Promise<void>;

  // Pickup Locations
  getAllPickupLocations(): Promise<PickupLocation[]>;
  getPickupLocationById(id: number): Promise<PickupLocation | undefined>;
  createPickupLocation(location: InsertPickupLocation): Promise<PickupLocation>;
  updatePickupLocation(id: number, location: Partial<InsertPickupLocation>): Promise<PickupLocation>;
  deletePickupLocation(id: number): Promise<void>;

  // Menu Items
  getAllMenuItems(): Promise<MenuItem[]>;
  getMenuItemsByCategory(category: string): Promise<MenuItem[]>;
  createMenuItem(item: InsertMenuItem): Promise<MenuItem>;

  // Orders
  getUserOrders(userId: number): Promise<OrderWithLocation[]>;
  getAllOrders(): Promise<Order[]>;
  getOrderById(orderId: number): Promise<Order | undefined>;
  getOrdersByPickupLocation(pickupLocationId: number, status?: string, date?: string, mealType?: string): Promise<Order[]>;
  getEmployeeOrdersForPickup(userId: number, pickupLocationId: number): Promise<Order[]>;
  checkDuplicateOrder(userId: number, date: string, mealType: string): Promise<Order | undefined>;
  createOrder(order: InsertOrder): Promise<Order>;
  updateOrderStatus(orderId: number, status: string): Promise<Order>;
  updateOrderPickupLocation(orderId: number, pickupLocationId: number): Promise<Order>;
  deleteOrder(orderId: number): Promise<void>;
  addOrderItem(orderItem: InsertOrderItem): Promise<OrderItem>;
  getOrderItems(orderId: number): Promise<OrderItem[]>;

  // SMTP Settings
  getSmtpSettings(): Promise<SmtpSettings | undefined>;
  createSmtpSettings(settings: InsertSmtpSettings): Promise<SmtpSettings>;
  updateSmtpSettings(id: number, settings: Partial<InsertSmtpSettings>): Promise<SmtpSettings>;

  // Email Recipients
  getAllEmailRecipients(): Promise<EmailRecipient[]>;
  getEmailRecipientById(id: number): Promise<EmailRecipient | undefined>;
  createEmailRecipient(recipient: InsertEmailRecipient): Promise<EmailRecipient>;
  updateEmailRecipient(id: number, recipient: Partial<InsertEmailRecipient>): Promise<EmailRecipient>;
  deleteEmailRecipient(id: number): Promise<void>;

  // Audit Logs
  createAuditLog(log: InsertAuditLog): Promise<AuditLog>;
  getAuditLogs(filters?: {
    userId?: number;
    action?: string;
    entityType?: string;
    status?: string;
    startDate?: string;
    endDate?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ logs: AuditLog[]; total: number }>;

  // System Settings
  getSystemSettings(): Promise<SystemSettings>;
  updateSystemSettings(settings: Partial<InsertSystemSettings>): Promise<SystemSettings>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async getUserByEmployeeId(employeeId: string): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(
        or(
          eq(users.employeeId, employeeId),
          eq(users.username, employeeId),
          eq(users.employeeCode, employeeId)
        )
      )
      .limit(1);
    return user || undefined;
  }

  async getUserByEmployeeCode(employeeCode: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.employeeCode, employeeCode));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async updateUser(id: number, userData: Partial<InsertUser>): Promise<User> {
    console.log(`[STORAGE] updateUser: id=${id}, data=`, userData);
    const [user] = await db
      .update(users)
      .set(userData)
      .where(eq(users.id, id))
      .returning();
    console.log(`[STORAGE] updateUser result: id=${user.id}, username=${user.username}`);
    return user;
  }

  async deleteUser(id: number): Promise<void> {
    await db.delete(users).where(eq(users.id, id));
  }

  async hasUserOrders(userId: number): Promise<boolean> {
    const [existingOrder] = await db
      .select({ id: orders.id })
      .from(orders)
      .where(eq(orders.userId, userId))
      .limit(1);

    return existingOrder !== undefined;
  }

  async deleteUserWithOrders(id: number): Promise<void> {
    // Сначала удаляем элементы заказов
    await db.delete(orderItems).where(
      eq(orderItems.orderId,
        db.select({ id: orders.id }).from(orders).where(eq(orders.userId, id))
      )
    );

    // Затем удаляем заказы
    await db.delete(orders).where(eq(orders.userId, id));

    // И наконец удаляем пользователя
    await db.delete(users).where(eq(users.id, id));
  }

  async deleteAllEmployees(): Promise<number> {
    // Получаем всех пользователей с ролью 'user' (сотрудники)
    const employees = await db.select().from(users).where(eq(users.role, 'user'));

    // Удаляем каждого сотрудника вместе с его заказами
    for (const employee of employees) {
      await this.deleteUserWithOrders(employee.id);
    }

    return employees.length;
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users);
  }

  // Organizations
  async getAllOrganizations(): Promise<Organization[]> {
    return await db.select().from(organizations).where(eq(organizations.active, true));
  }

  async getOrganizationById(id: number): Promise<Organization | undefined> {
    const [org] = await db.select().from(organizations).where(eq(organizations.id, id));
    return org;
  }

  async getOrganizationByName(name: string): Promise<Organization | undefined> {
    const [org] = await db.select().from(organizations).where(eq(organizations.name, name));
    return org;
  }

  async createOrganization(orgData: InsertOrganization): Promise<Organization> {
    const [org] = await db
      .insert(organizations)
      .values(orgData)
      .returning();
    return org;
  }

  async updateOrganization(id: number, orgData: Partial<InsertOrganization>): Promise<Organization> {
    const [org] = await db
      .update(organizations)
      .set(orgData)
      .where(eq(organizations.id, id))
      .returning();
    return org;
  }

  async deleteOrganization(id: number): Promise<void> {
    // Сначала находим всех пользователей организации
    const orgUsers = await db.select().from(users).where(eq(users.organizationId, id));

    // Удаляем каждого пользователя вместе с его заказами
    for (const user of orgUsers) {
      await this.deleteUserWithOrders(user.id);
    }

    // Удалить организацию
    await db.delete(organizations).where(eq(organizations.id, id));
  }

  // Locations
  async getAllLocations(): Promise<Location[]> {
    return await db.select().from(locations).where(eq(locations.active, true));
  }

  async getLocationById(id: number): Promise<Location | undefined> {
    const [location] = await db.select().from(locations).where(eq(locations.id, id));
    return location;
  }

  async createLocation(locationData: InsertLocation): Promise<Location> {
    const [location] = await db
      .insert(locations)
      .values(locationData)
      .returning();
    return location;
  }

  async updateLocation(id: number, locationData: Partial<InsertLocation>): Promise<Location> {
    const [location] = await db
      .update(locations)
      .set(locationData)
      .where(eq(locations.id, id))
      .returning();
    return location;
  }

  async deleteLocation(id: number): Promise<void> {
    await db.delete(locations).where(eq(locations.id, id));
  }

  // Pickup Locations
  async getAllPickupLocations(): Promise<PickupLocation[]> {
    return await db.select().from(pickupLocations).where(eq(pickupLocations.active, true));
  }


  async getPickupLocationById(id: number): Promise<PickupLocation | undefined> {
    const [location] = await db.select().from(pickupLocations).where(eq(pickupLocations.id, id));
    return location;
  }

  async createPickupLocation(locationData: InsertPickupLocation): Promise<PickupLocation> {
    const [location] = await db
      .insert(pickupLocations)
      .values(locationData)
      .returning();
    return location;
  }

  async updatePickupLocation(id: number, locationData: Partial<InsertPickupLocation>): Promise<PickupLocation> {
    const [location] = await db
      .update(pickupLocations)
      .set(locationData)
      .where(eq(pickupLocations.id, id))
      .returning();
    return location;
  }

  async deletePickupLocation(id: number): Promise<void> {
    await db.delete(pickupLocations).where(eq(pickupLocations.id, id));
  }

  async getAllMenuItems(): Promise<MenuItem[]> {
    return await db.select().from(menuItems);
  }

  async getMenuItemsByCategory(category: string): Promise<MenuItem[]> {
    return await db.select().from(menuItems).where(eq(menuItems.category, category));
  }

  async createMenuItem(item: InsertMenuItem): Promise<MenuItem> {
    const [menuItem] = await db
      .insert(menuItems)
      .values(item)
      .returning();
    return menuItem;
  }

  async getUserOrders(userId: number): Promise<OrderWithLocation[]> {
    // Получаем заказы за последнюю неделю
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    // Явная типизация результата select для соответствия OrderWithLocation
    const results: OrderWithLocation[] = await db
      .select({
        id: orders.id,
        userId: orders.userId,
        mealType: orders.mealType,
        pickupLocationId: orders.pickupLocationId,
        location: pickupLocations.name,
        date: orders.date,
        status: orders.status,
        totalAmount: orders.totalAmount,
        deliveryTime: orders.deliveryTime,
        notes: orders.notes,
        createdAt: orders.createdAt,
        updatedAt: orders.updatedAt,
      })
      .from(orders)
      .leftJoin(pickupLocations, eq(orders.pickupLocationId, pickupLocations.id))
      .where(
        and(
          eq(orders.userId, userId),
          gte(orders.date, oneWeekAgo.toISOString().split('T')[0])
        )
      )
      .orderBy(desc(orders.createdAt)) as OrderWithLocation[];

    return results;
  }

  async checkDuplicateOrder(userId: number, date: string, mealType: string): Promise<Order | undefined> {
    const [existingOrder] = await db
      .select()
      .from(orders)
      .where(
        and(
          eq(orders.userId, userId),
          eq(orders.date, date),
          eq(orders.mealType, mealType)
        )
      )
      .limit(1);

    return existingOrder;
  }

  async createOrder(order: InsertOrder): Promise<Order> {
    const [newOrder] = await db
      .insert(orders)
      .values(order)
      .returning();
    return newOrder;
  }

  async updateOrderStatus(orderId: number, status: string): Promise<Order> {
    const updateData: any = {
      status,
      updatedAt: new Date()
    };

    // Устанавливаем время выдачи при выдаче заказа
    if (status === 'picked_up') {
      updateData.deliveryTime = new Date();
    }

    const [updatedOrder] = await db
      .update(orders)
      .set(updateData)
      .where(eq(orders.id, orderId))
      .returning();
    return updatedOrder;
  }

  async updateOrderPickupLocation(orderId: number, pickupLocationId: number): Promise<Order> {
    const [updatedOrder] = await db
      .update(orders)
      .set({
        pickupLocationId,
        updatedAt: new Date()
      })
      .where(eq(orders.id, orderId))
      .returning();
    return updatedOrder;
  }

  async deleteOrder(orderId: number): Promise<void> {
    // Удаляем связанные order items
    await db.delete(orderItems).where(eq(orderItems.orderId, orderId));
    // Удаляем сам заказ
    await db.delete(orders).where(eq(orders.id, orderId));
  }

  async addOrderItem(orderItem: InsertOrderItem): Promise<OrderItem> {
    const [newOrderItem] = await db
      .insert(orderItems)
      .values(orderItem)
      .returning();
    return newOrderItem;
  }

  async getOrderItems(orderId: number): Promise<OrderItem[]> {
    return await db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
  }

  async getAllOrders(): Promise<Order[]> {
    const allOrders = await db.select().from(orders);
    return allOrders;
  }

  async getOrderById(orderId: number): Promise<Order | undefined> {
    const [order] = await db.select().from(orders).where(eq(orders.id, orderId));
    return order || undefined;
  }

  async getOrdersByPickupLocation(pickupLocationId: number, status?: string, date?: string, mealType?: string): Promise<Order[]> {
    const conditions = [eq(orders.pickupLocationId, pickupLocationId)];

    if (status) {
      conditions.push(eq(orders.status, status));
    }

    if (date) {
      conditions.push(eq(orders.date, date));
    }

    if (mealType) {
      conditions.push(eq(orders.mealType, mealType));
    }

    return await db
      .select()
      .from(orders)
      .where(and(...conditions))
      .orderBy(desc(orders.createdAt));
  }

  async getEmployeeOrdersForPickup(userId: number, pickupLocationId: number): Promise<Order[]> {
    const currentDate = getTodayDate();

    return await db
      .select()
      .from(orders)
      .where(
        and(
          eq(orders.userId, userId),
          eq(orders.pickupLocationId, pickupLocationId),
          eq(orders.status, 'confirmed'),
          eq(orders.date, currentDate)
        )
      )
      .orderBy(orders.date);
  }

  async getSmtpSettings(): Promise<SmtpSettings | undefined> {
    const [settings] = await db.select().from(smtpSettings).limit(1);
    return settings || undefined;
  }

  async createSmtpSettings(insertSettings: InsertSmtpSettings): Promise<SmtpSettings> {
    await db.delete(smtpSettings);
    const [settings] = await db
      .insert(smtpSettings)
      .values(insertSettings)
      .returning();
    return settings;
  }

  async updateSmtpSettings(id: number, settingsData: Partial<InsertSmtpSettings>): Promise<SmtpSettings> {
    const [settings] = await db
      .update(smtpSettings)
      .set({ ...settingsData, updatedAt: new Date() })
      .where(eq(smtpSettings.id, id))
      .returning();
    return settings;
  }

  async getAllEmailRecipients(): Promise<EmailRecipient[]> {
    return await db.select().from(emailRecipients).orderBy(emailRecipients.name);
  }

  async getEmailRecipientById(id: number): Promise<EmailRecipient | undefined> {
    const [recipient] = await db.select().from(emailRecipients).where(eq(emailRecipients.id, id));
    return recipient || undefined;
  }

  async createEmailRecipient(insertRecipient: InsertEmailRecipient): Promise<EmailRecipient> {
    const [recipient] = await db
      .insert(emailRecipients)
      .values(insertRecipient)
      .returning();
    return recipient;
  }

  async updateEmailRecipient(id: number, recipientData: Partial<InsertEmailRecipient>): Promise<EmailRecipient> {
    const [recipient] = await db
      .update(emailRecipients)
      .set({ ...recipientData, updatedAt: new Date() })
      .where(eq(emailRecipients.id, id))
      .returning();
    return recipient;
  }

  async deleteEmailRecipient(id: number): Promise<void> {
    await db.delete(emailRecipients).where(eq(emailRecipients.id, id));
  }

  async createAuditLog(insertLog: InsertAuditLog): Promise<AuditLog> {
    const [log] = await db
      .insert(auditLogs)
      .values(insertLog)
      .returning();
    return log;
  }

  async getAuditLogs(filters?: {
    userId?: number;
    action?: string;
    entityType?: string;
    status?: string;
    startDate?: string;
    endDate?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ logs: any[]; total: number }> {
    const conditions = [];

    if (filters?.userId) {
      conditions.push(eq(auditLogs.userId, filters.userId));
    }

    if (filters?.action) {
      conditions.push(eq(auditLogs.action, filters.action));
    }

    if (filters?.entityType) {
      conditions.push(eq(auditLogs.entityType, filters.entityType));
    }

    if (filters?.status) {
      conditions.push(eq(auditLogs.status, filters.status));
    }

    if (filters?.startDate) {
      conditions.push(gte(auditLogs.createdAt, new Date(filters.startDate)));
    }

    if (filters?.endDate) {
      const endDate = new Date(filters.endDate);
      endDate.setHours(23, 59, 59, 999);
      conditions.push(lte(auditLogs.createdAt, endDate));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const logs = await db
      .select({
        id: auditLogs.id,
        userId: auditLogs.userId,
        username: auditLogs.username,
        userFullName: users.fullName,
        action: auditLogs.action,
        entityType: auditLogs.entityType,
        entityId: auditLogs.entityId,
        details: auditLogs.details,
        ipAddress: auditLogs.ipAddress,
        userAgent: auditLogs.userAgent,
        status: auditLogs.status,
        errorMessage: auditLogs.errorMessage,
        createdAt: auditLogs.createdAt,
      })
      .from(auditLogs)
      .leftJoin(users, eq(auditLogs.userId, users.id))
      .where(whereClause)
      .orderBy(desc(auditLogs.createdAt))
      .limit(filters?.limit || 100)
      .offset(filters?.offset || 0);

    const [{ total }] = await db
      .select({ total: count() })
      .from(auditLogs)
      .where(whereClause);

    return { logs, total: Number(total) };
  }

  // System Settings
  async getSystemSettings(): Promise<SystemSettings> {
    const [settings] = await db.select().from(systemSettings).limit(1);
    if (!settings) {
      const [newSettings] = await db
        .insert(systemSettings)
        .values({
          maintenanceMode: false,
          maintenanceMessage: "На сайте ведутся технические работы. Пожалуйста, зайдите позже!",
        })
        .returning();
      return newSettings;
    }
    return settings;
  }

  async updateSystemSettings(settingsData: Partial<InsertSystemSettings>): Promise<SystemSettings> {
    const currentSettings = await this.getSystemSettings();
    const [updatedSettings] = await db
      .update(systemSettings)
      .set({ ...settingsData, updatedAt: new Date() })
      .where(eq(systemSettings.id, currentSettings.id))
      .returning();
    return updatedSettings;
  }
}

export const storage = new DatabaseStorage();
