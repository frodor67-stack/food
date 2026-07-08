import { Express } from 'express';
import { db } from '../db';
import { users, emailRecipients, organizations, orders, orderItems, smtpSettings, ftpSyncSettings } from '@shared/schema';
import { eq, desc, and } from 'drizzle-orm';
import { userService } from '../services/user.service';
import { storage } from '../storage';
import { logAuditAction } from '../utils/auditLogger';

/**
 * SuperAdmin routes
 * Handles high-level administration: users, email recipients, database management
 */
export function registerSuperAdminRoutes(app: Express) {

    // ============================================================================
    // USER MANAGEMENT
    // ============================================================================

    /**
     * GET /api/superadmin/users
     * Get all users
     */
    app.get("/api/superadmin/users", async (req, res) => {
        try {
            const userId = req.headers['x-user-id'];
            const userRole = req.headers['x-user-role'];

            if (!userId || userRole !== 'superadmin') {
                return res.status(403).json({ message: "Доступ запрещен" });
            }

            const allUsers = await userService.getAllUsers();
            res.json(allUsers);
        } catch (error: any) {
            console.error("Get superadmin users error:", error);
            res.status(500).json({ message: "Ошибка получения пользователей", error: error.message });
        }
    });

    /**
     * POST /api/superadmin/users
     * Create user
     */
    app.post("/api/superadmin/users", async (req, res) => {
        try {
            const userId = req.headers['x-user-id'];
            const userRole = req.headers['x-user-role'];

            if (!userId || userRole !== 'superadmin') {
                return res.status(403).json({ message: "Доступ запрещен" });
            }

            const newUser = await userService.createUser(req.body);

            await logAuditAction(req, {
                userId: parseInt(userId as string),
                action: "create_user",
                entityType: "user",
                entityId: newUser.id,
                details: { username: newUser.username, role: newUser.role },
            });

            res.status(201).json(newUser);
        } catch (error: any) {
            console.error("Create user error:", error);
            res.status(500).json({ message: "Ошибка создания пользователя", error: error.message });
        }
    });

    /**
     * PUT /api/superadmin/users/:id
     * Update user
     */
    app.put("/api/superadmin/users/:id", async (req, res) => {
        try {
            const userId = req.headers['x-user-id'];
            const userRole = req.headers['x-user-role'];

            if (!userId || userRole !== 'superadmin') {
                return res.status(403).json({ message: "Доступ запрещен" });
            }

            const targetId = parseInt(req.params.id);
            const updatedUser = await userService.updateUser(targetId, req.body);

            await logAuditAction(req, {
                userId: parseInt(userId as string),
                action: "update_user",
                entityType: "user",
                entityId: targetId,
                details: req.body,
            });

            res.json(updatedUser);
        } catch (error: any) {
            console.error("Update user error:", error);
            res.status(500).json({ message: "Ошибка обновления пользователя", error: error.message });
        }
    });

    /**
     * DELETE /api/superadmin/users/:id
     * Delete user
     */
    app.delete("/api/superadmin/users/:id", async (req, res) => {
        try {
            const userId = req.headers['x-user-id'];
            const userRole = req.headers['x-user-role'];

            if (!userId || userRole !== 'superadmin') {
                return res.status(403).json({ message: "Доступ запрещен" });
            }

            const targetId = parseInt(req.params.id);
            await userService.deleteUser(targetId);

            await logAuditAction(req, {
                userId: parseInt(userId as string),
                action: "delete_user",
                entityType: "user",
                entityId: targetId,
            });

            res.json({ message: "Пользователь удален" });
        } catch (error: any) {
            console.error("Delete user error:", error);
            if (error instanceof Error && error.message.includes("история заказов")) {
                return res.status(400).json({ message: error.message });
            }
            res.status(500).json({ message: "Ошибка удаления пользователя", error: error.message });
        }
    });

    // ============================================================================
    // EMAIL RECIPIENTS MANAGEMENT
    // ============================================================================

    /**
     * GET /api/superadmin/email-recipients
     * Get all email recipients
     */
    app.get("/api/superadmin/email-recipients", async (req, res) => {
        try {
            const userId = req.headers['x-user-id'];
            const userRole = req.headers['x-user-role'];

            if (!userId || userRole !== 'superadmin') {
                return res.status(403).json({ message: "Доступ запрещен" });
            }

            const recipients = await db.query.emailRecipients.findMany({
                orderBy: [desc(emailRecipients.createdAt)],
            });

            res.json(recipients);
        } catch (error: any) {
            console.error("Get email recipients error:", error);
            res.status(500).json({ message: "Ошибка получения получателей", error: error.message });
        }
    });

    /**
     * POST /api/superadmin/email-recipients
     * Create email recipient
     */
    app.post("/api/superadmin/email-recipients", async (req, res) => {
        try {
            const userId = req.headers['x-user-id'];
            const userRole = req.headers['x-user-role'];

            if (!userId || userRole !== 'superadmin') {
                return res.status(403).json({ message: "Доступ запрещен" });
            }

            const [newRecipient] = await db.insert(emailRecipients)
                .values(req.body)
                .returning();

            await logAuditAction(req, {
                userId: parseInt(userId as string),
                action: "create_email_recipient",
                entityType: "email_recipient",
                entityId: newRecipient.id,
                details: { email: newRecipient.email },
            });

            res.status(201).json(newRecipient);
        } catch (error: any) {
            console.error("Create email recipient error:", error);
            res.status(500).json({ message: "Ошибка создания получателя", error: error.message });
        }
    });

    /**
     * PUT /api/superadmin/email-recipients/:id
     * Update email recipient
     */
    app.put("/api/superadmin/email-recipients/:id", async (req, res) => {
        try {
            const userId = req.headers['x-user-id'];
            const userRole = req.headers['x-user-role'];

            if (!userId || userRole !== 'superadmin') {
                return res.status(403).json({ message: "Доступ запрещен" });
            }

            const targetId = parseInt(req.params.id);
            const [updatedRecipient] = await db.update(emailRecipients)
                .set(req.body)
                .where(eq(emailRecipients.id, targetId))
                .returning();

            await logAuditAction(req, {
                userId: parseInt(userId as string),
                action: "update_email_recipient",
                entityType: "email_recipient",
                entityId: targetId,
                details: req.body,
            });

            res.json(updatedRecipient);
        } catch (error: any) {
            console.error("Update email recipient error:", error);
            res.status(500).json({ message: "Ошибка обновления получателя", error: error.message });
        }
    });

    /**
     * DELETE /api/superadmin/email-recipients/:id
     * Delete email recipient
     */
    app.delete("/api/superadmin/email-recipients/:id", async (req, res) => {
        try {
            const userId = req.headers['x-user-id'];
            const userRole = req.headers['x-user-role'];

            if (!userId || userRole !== 'superadmin') {
                return res.status(403).json({ message: "Доступ запрещен" });
            }

            const targetId = parseInt(req.params.id);
            await db.delete(emailRecipients)
                .where(eq(emailRecipients.id, targetId));

            await logAuditAction(req, {
                userId: parseInt(userId as string),
                action: "delete_email_recipient",
                entityType: "email_recipient",
                entityId: targetId,
            });

            res.json({ message: "Получатель удален" });
        } catch (error: any) {
            console.error("Delete email recipient error:", error);
            res.status(500).json({ message: "Ошибка удаления получателя", error: error.message });
        }
    });

    // ============================================================================
    // DATABASE MANAGEMENT
    // ============================================================================

    /**
     * GET /api/superadmin/database/export
     * Export database to JSON
     */
    app.get("/api/superadmin/database/export", async (req, res) => {
        try {
            const userId = req.headers['x-user-id'];
            const userRole = req.headers['x-user-role'];

            if (!userId || userRole !== 'superadmin') {
                return res.status(403).json({ message: "Доступ запрещен" });
            }

            const allUsers = await db.select().from(users);
            const allOrganizations = await db.select().from(organizations);
            const allOrders = await db.select().from(orders);
            const allOrderItems = await db.select().from(orderItems);
            const allSmtpSettings = await db.select().from(smtpSettings);
            const allFtpSettings = await db.select().from(ftpSyncSettings);
            const allRecipients = await db.select().from(emailRecipients);

            const exportData = {
                timestamp: new Date().toISOString(),
                version: "1.0",
                data: {
                    users: allUsers,
                    organizations: allOrganizations,
                    orders: allOrders,
                    orderItems: allOrderItems,
                    smtpSettings: allSmtpSettings,
                    ftpSyncSettings: allFtpSettings,
                    emailRecipients: allRecipients
                }
            };

            res.setHeader('Content-Type', 'application/json');
            res.setHeader('Content-Disposition', `attachment; filename=database_export_${new Date().toISOString().split('T')[0]}.json`);
            res.json(exportData);

            await logAuditAction(req, {
                userId: parseInt(userId as string),
                action: "export_database",
                entityType: "system",
                details: { timestamp: exportData.timestamp },
            });

        } catch (error: any) {
            console.error("Database export error:", error);
            res.status(500).json({ message: "Ошибка экспорта базы данных", error: error.message });
        }
    });

    /**
     * POST /api/superadmin/database/import
     * Import database from JSON
     */
    app.post("/api/superadmin/database/import", async (req, res) => {
        try {
            const userId = req.headers['x-user-id'];
            const userRole = req.headers['x-user-role'];

            if (!userId || userRole !== 'superadmin') {
                return res.status(403).json({ message: "Доступ запрещен" });
            }

            const { data } = req.body;

            if (!data) {
                return res.status(400).json({ message: "Нет данных для импорта" });
            }

            // Transactional import would be better, but for now simple sequential inserts
            // Note: This is a simplified import. In production, you'd want to handle conflicts,
            // clear existing data (optional), and ensure referential integrity.
            // For now, we'll just try to insert and log errors.

            const results = {
                organizations: 0,
                users: 0,
                orders: 0,
                errors: [] as string[]
            };

            // Import Organizations
            if (data.organizations && Array.isArray(data.organizations)) {
                for (const org of data.organizations) {
                    try {
                        await db.insert(organizations).values(org).onConflictDoNothing();
                        results.organizations++;
                    } catch (e: any) {
                        results.errors.push(`Org ${org.name}: ${e.message}`);
                    }
                }
            }

            // Import Users
            if (data.users && Array.isArray(data.users)) {
                for (const user of data.users) {
                    try {
                        await db.insert(users).values(user).onConflictDoNothing();
                        results.users++;
                    } catch (e: any) {
                        results.errors.push(`User ${user.username}: ${e.message}`);
                    }
                }
            }

            // Import other tables as needed...

            await logAuditAction(req, {
                userId: parseInt(userId as string),
                action: "import_database",
                entityType: "system",
                details: { results },
            });

            res.json({ message: "Импорт завершен", details: results });

        } catch (error: any) {
            console.error("Database import error:", error);
            res.status(500).json({ message: "Ошибка импорта базы данных", error: error.message });
        }
    });

    // ============================================================================
    // SYSTEM SETTINGS
    // ============================================================================

    /**
     * GET /api/superadmin/system-settings
     * Get system settings
     */
    app.get("/api/superadmin/system-settings", async (req, res) => {
        try {
            const userId = req.headers['x-user-id'];
            const userRole = req.headers['x-user-role'];

            if (!userId || userRole !== 'superadmin') {
                return res.status(403).json({ message: "Доступ запрещен" });
            }

            const settings = await storage.getSystemSettings();
            res.json(settings);
        } catch (error: any) {
            console.error("Get system settings error:", error);
            res.status(500).json({ message: "Ошибка получения настроек", error: error.message });
        }
    });

    /**
     * PATCH /api/superadmin/system-settings
     * Update system settings
     */
    app.patch("/api/superadmin/system-settings", async (req, res) => {
        try {
            const userId = req.headers['x-user-id'];
            const userRole = req.headers['x-user-role'];

            if (!userId || userRole !== 'superadmin') {
                return res.status(403).json({ message: "Доступ запрещен" });
            }

            const updatedSettings = await storage.updateSystemSettings(req.body);

            await logAuditAction(req, {
                userId: parseInt(userId as string),
                action: "update_system_settings",
                entityType: "system",
                details: req.body,
            });

            res.json(updatedSettings);
        } catch (error: any) {
            console.error("Update system settings error:", error);
            res.status(500).json({ message: "Ошибка обновления настроек", error: error.message });
        }
    });
}
