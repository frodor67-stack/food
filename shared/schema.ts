import { pgTable, text, serial, timestamp, jsonb, index, varchar, integer, decimal, boolean } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

export const organizations = pgTable("organizations", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  code: text("code").notNull().unique(),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const locations = pgTable("locations", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  address: text("address"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const pickupLocations = pgTable("pickup_locations", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  locationId: integer("location_id").references(() => locations.id),
  active: boolean("active").notNull().default(true),
  isVisibleToUsers: boolean("is_visible_to_users").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").notNull().default("user"), // user, admin, operator, superadmin, supplier, accountant
  organizationId: integer("organization_id").references(() => organizations.id),
  pickupLocationId: integer("pickup_location_id").references(() => pickupLocations.id), // Для операторов - ссылка на pickup_locations
  allowedMealTypes: text("allowed_meal_types").array(), // Для операторов и поставщиков - разрешенные периоды выдачи (breakfast, lunch, dinner, night)
  allowedLocationIds: integer("allowed_location_ids").array(), // Для операторов - разрешенные местоположения
  allowedOrganizationIds: integer("allowed_organization_ids").array(), // Для поставщиков и бухгалтеров - разрешенные организации
  allowedPickupLocationIds: integer("allowed_pickup_location_ids").array(), // Для поставщиков - разрешенные места выдачи
  supplierReportFormat: text("supplier_report_format"), // Для поставщиков - формат отчета (detailed, summary)
  employeeId: text("employee_id").unique(), // Уникальный табельный номер
  employeeCode: text("employee_code").unique(), // Уникальный код физического лица
  fullName: text("full_name"),
  email: text("email"),
  qrCode: text("qr_code"),
  preferredMenu: text("preferred_menu").default("russian"), // russian, turkish
  adminPermissions: text("admin_permissions").array(), // orders, users, organizations, reports, delete_users
  createdAt: timestamp("created_at").defaultNow(),
});

export const menuItems = pgTable("menu_items", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  category: text("category").notNull(),
  available: boolean("available").notNull().default(true),
  imageUrl: text("image_url"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  mealType: text("meal_type").notNull(), // breakfast, lunch, dinner, night
  menuLanguage: text("menu_language"), // russian, turkish
  pickupLocationId: integer("pickup_location_id").notNull().references(() => pickupLocations.id),
  date: text("date").notNull(),
  status: text("status").notNull().default("confirmed"), // confirmed, picked_up
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }).default("0"),
  deliveryTime: timestamp("delivery_time"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const orderItems = pgTable("order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull().references(() => orders.id),
  menuItemId: integer("menu_item_id").notNull().references(() => menuItems.id),
  quantity: integer("quantity").notNull(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
});

export const smtpSettings = pgTable("smtp_settings", {
  id: serial("id").primaryKey(),
  host: text("host").notNull(),
  port: integer("port").notNull(),
  secure: boolean("secure").notNull().default(true),
  username: text("username").notNull(),
  password: text("password").notNull(),
  fromEmail: text("from_email").notNull(),
  fromName: text("from_name").notNull(),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const emailRecipients = pgTable("email_recipients", {
  id: serial("id").primaryKey(),
  email: text("email").notNull(),
  name: text("name").notNull(),
  reportTypes: text("report_types").array().notNull(), // daily, weekly, monthly
  scheduleTime: text("schedule_time").notNull(), // HH:MM format
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const auditLogs = pgTable("audit_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  username: text("username"),
  action: text("action").notNull(), // create_order, issue_order, create_user, update_user, delete_user, login, etc.
  entityType: text("entity_type"), // order, user, organization, etc.
  entityId: integer("entity_id"),
  details: jsonb("details"), // JSON с деталями действия
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  status: text("status").notNull().default("success"), // success, error
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const ftpSyncSettings = pgTable("ftp_sync_settings", {
  id: serial("id").primaryKey(),
  host: text("host").notNull(),
  port: integer("port").notNull().default(21),
  path: text("path").notNull().default("/"),
  username: text("username").notNull(),
  password: text("password").notNull(),
  cronSchedule: text("cron_schedule").notNull().default("0 2 * * *"), // Every day at 2:00 AM by default
  notificationEmail: text("notification_email"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const systemSettings = pgTable("system_settings", {
  id: serial("id").primaryKey(),
  maintenanceMode: boolean("maintenance_mode").notNull().default(false),
  maintenanceMessage: text("maintenance_message").notNull().default("На сайте ведутся технические работы. Пожалуйста, зайдите позже!"),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const syncLogs = pgTable("sync_logs", {
  id: serial("id").primaryKey(),
  status: text("status").notNull(), // success, error, partial
  startedAt: timestamp("started_at").notNull(),
  completedAt: timestamp("completed_at"),
  filesProcessed: integer("files_processed").notNull().default(0),
  employeesAdded: integer("employees_added").notNull().default(0),
  employeesUpdated: integer("employees_updated").notNull().default(0),
  organizationsCreated: integer("organizations_created").notNull().default(0),
  errors: jsonb("errors"), // Array of error objects
  triggeredBy: text("triggered_by").notNull(), // manual, scheduled
  triggeredByUserId: integer("triggered_by_user_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
}).extend({
  email: z.union([z.string(), z.null()]).optional(),
  adminPermissions: z.array(z.string()).optional(),
});

// Схема для создания пользователя с валидацией пароля (запрет "123456")
export const createUserWithPasswordSchema = insertUserSchema.extend({
  password: z.string()
    .min(6, "Пароль должен содержать минимум 6 символов")
    .refine((val) => val !== "123456", {
      message: "Пароль не может быть \"123456\". Придумайте другой пароль",
    }),
});

export const insertMenuItemSchema = createInsertSchema(menuItems).omit({
  id: true,
  createdAt: true,
});

export const insertOrderSchema = createInsertSchema(orders).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertOrderItemSchema = createInsertSchema(orderItems).omit({
  id: true,
});

export const insertOrganizationSchema = createInsertSchema(organizations).omit({
  id: true,
  createdAt: true,
});

export const insertLocationSchema = createInsertSchema(locations).omit({
  id: true,
  createdAt: true,
});

export const insertPickupLocationSchema = createInsertSchema(pickupLocations).omit({
  id: true,
  createdAt: true,
});

export const insertSmtpSettingsSchema = createInsertSchema(smtpSettings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertEmailRecipientSchema = createInsertSchema(emailRecipients).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAuditLogSchema = createInsertSchema(auditLogs).omit({
  id: true,
  createdAt: true,
});

export const insertFtpSyncSettingsSchema = createInsertSchema(ftpSyncSettings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertSyncLogSchema = createInsertSchema(syncLogs).omit({
  id: true,
  createdAt: true,
});

export const insertSystemSettingsSchema = createInsertSchema(systemSettings).omit({
  id: true,
  updatedAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type Organization = typeof organizations.$inferSelect;
export type InsertOrganization = z.infer<typeof insertOrganizationSchema>;
export type Location = typeof locations.$inferSelect;
export type InsertLocation = z.infer<typeof insertLocationSchema>;
export type PickupLocation = typeof pickupLocations.$inferSelect;
export type InsertPickupLocation = z.infer<typeof insertPickupLocationSchema>;
export type MenuItem = typeof menuItems.$inferSelect;
export type InsertMenuItem = z.infer<typeof insertMenuItemSchema>;
export type Order = typeof orders.$inferSelect;
export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type OrderItem = typeof orderItems.$inferSelect;
export type InsertOrderItem = z.infer<typeof insertOrderItemSchema>;
export type SmtpSettings = typeof smtpSettings.$inferSelect;
export type InsertSmtpSettings = z.infer<typeof insertSmtpSettingsSchema>;
export type EmailRecipient = typeof emailRecipients.$inferSelect;
export type InsertEmailRecipient = z.infer<typeof insertEmailRecipientSchema>;
export type AuditLog = typeof auditLogs.$inferSelect;
export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;
export type FtpSyncSettings = typeof ftpSyncSettings.$inferSelect;
export type InsertFtpSyncSettings = z.infer<typeof insertFtpSyncSettingsSchema>;
export type SyncLog = typeof syncLogs.$inferSelect;
export type InsertSyncLog = z.infer<typeof insertSyncLogSchema>;
export type SystemSettings = typeof systemSettings.$inferSelect;
export type InsertSystemSettings = z.infer<typeof insertSystemSettingsSchema>;

// Расширенный тип Order с информацией о месте выдачи
export type OrderWithLocation = Order & {
  location: string | null;
};
