import { Express } from 'express';
import { storage } from '../storage';
import { logAuditAction } from '../utils/auditLogger';
import { insertFtpSyncSettingsSchema, ftpSyncSettings } from '@shared/schema';
import { eq } from 'drizzle-orm';
import { db } from '../db';
import { performSync, testFtpConnection } from '../ftpSync';
import { updateFtpSchedule } from '../ftp-scheduler';
import cron from 'node-cron';

/**
 * FTP routes
 * Handles FTP synchronization settings and manual triggers
 */
export function registerFtpRoutes(app: Express) {

    /**
     * GET /api/superadmin/ftp-settings
     * Get FTP settings
     */
    app.get("/api/superadmin/ftp-settings", async (req, res) => {
        try {
            const userId = req.headers['x-user-id'];
            const userRole = req.headers['x-user-role'];

            if (!userId || userRole !== 'superadmin') {
                return res.status(403).json({ message: "Доступ запрещен. Требуется роль СуперАдмина" });
            }

            const settings = await db.query.ftpSyncSettings.findFirst({
                where: (ftpSyncSettings, { eq }) => eq(ftpSyncSettings.active, true),
            });

            res.json(settings || {});
        } catch (error: any) {
            console.error("Error fetching FTP settings:", error);
            res.status(500).json({ message: "Ошибка получения настроек FTP", error: error.message });
        }
    });

    /**
     * POST /api/superadmin/ftp-settings
     * Create or update FTP settings
     */
    app.post("/api/superadmin/ftp-settings", async (req, res) => {
        try {
            const userId = req.headers['x-user-id'];
            const userRole = req.headers['x-user-role'];

            if (!userId || userRole !== 'superadmin') {
                return res.status(403).json({ message: "Доступ запрещен. Требуется роль СуперАдмина" });
            }

            const settingsData = insertFtpSyncSettingsSchema.parse(req.body);

            // Validate cron schedule
            if (settingsData.cronSchedule && !cron.validate(settingsData.cronSchedule)) {
                return res.status(400).json({
                    message: "Некорректный формат расписания cron. Используйте формат: * * * * * (минуты часы день месяц день_недели)"
                });
            }

            // Deactivate previous active settings
            await db
                .update(ftpSyncSettings)
                .set({ active: false })
                .where(eq(ftpSyncSettings.active, true));

            // Insert new settings
            const [newSettings] = await db
                .insert(ftpSyncSettings)
                .values({ ...settingsData, active: true })
                .returning();

            // Update FTP schedule
            await updateFtpSchedule();

            await logAuditAction(req, {
                userId: parseInt(userId as string),
                action: "update_ftp_settings",
                entityType: "ftp_sync_settings",
                entityId: newSettings.id,
                details: {
                    host: newSettings.host,
                    username: newSettings.username,
                    cronSchedule: newSettings.cronSchedule
                },
            });

            res.json(newSettings);
        } catch (error: any) {
            console.error("Error saving FTP settings:", error);
            res.status(500).json({ message: "Ошибка сохранения настроек FTP", error: error.message });
        }
    });

    /**
     * POST /api/superadmin/ftp-test
     * Test FTP connection
     */
    app.post("/api/superadmin/ftp-test", async (req, res) => {
        try {
            const userId = req.headers['x-user-id'];
            const userRole = req.headers['x-user-role'];

            if (!userId || userRole !== 'superadmin') {
                return res.status(403).json({ message: "Доступ запрещен. Требуется роль СуперАдмина" });
            }

            const { host, port, username, password, path } = req.body;

            if (!host || !username || !password) {
                return res.status(400).json({ message: "Не указаны параметры подключения" });
            }

            const result = await testFtpConnection({ host, port, username, password, path });

            res.json(result);
        } catch (error: any) {
            console.error("Error testing FTP connection:", error);
            res.status(500).json({
                message: error.message || "Ошибка тестирования подключения FTP"
            });
        }
    });

    /**
     * POST /api/superadmin/ftp-sync-now
     * Trigger manual FTP sync
     */
    app.post("/api/superadmin/ftp-sync-now", async (req, res) => {
        try {
            const userId = req.headers['x-user-id'];
            const userRole = req.headers['x-user-role'];

            if (!userId || userRole !== 'superadmin') {
                return res.status(403).json({ message: "Доступ запрещен. Требуется роль СуперАдмина" });
            }

            console.log("[FTP SYNC NOW] Manual sync triggered by user:", userId);

            // Run sync synchronously to return results
            try {
                const triggeredByUserId = (typeof userId === 'string')
                    ? parseInt(userId)
                    : (Array.isArray(userId) ? parseInt(userId[0]) : undefined);

                const result = await performSync('manual', triggeredByUserId);

                await logAuditAction(req, {
                    userId: parseInt(userId as string),
                    action: "manual_ftp_sync",
                    entityType: "ftp_sync",
                    entityId: 0,
                    details: { triggeredBy: userId, success: result.success },
                });

                res.json(result);
            } catch (err: any) {
                console.error("Sync error:", err);
                res.status(500).json({
                    message: "Ошибка синхронизации",
                    error: err.message
                });
            }
        } catch (error: any) {
            console.error("Error triggering FTP sync:", error);
            res.status(500).json({ message: "Ошибка запуска синхронизации", error: error.message });
        }
    });

    /**
     * GET /api/superadmin/sync-logs
     * Get sync history logs
     */
    app.get("/api/superadmin/sync-logs", async (req, res) => {
        try {
            const userId = req.headers['x-user-id'];
            const userRole = req.headers['x-user-role'];

            if (!userId || userRole !== 'superadmin') {
                return res.status(403).json({ message: "Доступ запрещен. Требуется роль СуперАдмина" });
            }

            const limit = parseInt(req.query.limit as string) || 25;
            const offset = parseInt(req.query.offset as string) || 0;

            const logs = await db.query.syncLogs.findMany({
                limit,
                offset,
                orderBy: (syncLogs, { desc }) => [desc(syncLogs.startedAt)],
            });

            // Get total count for pagination
            const allLogs = await db.query.syncLogs.findMany({
                columns: { id: true }
            });
            const total = allLogs.length;

            res.json({
                logs,
                total,
                limit,
                offset
            });
        } catch (error: any) {
            console.error("Error fetching sync logs:", error);
            res.status(500).json({ message: "Ошибка получения истории синхронизации", error: error.message });
        }
    });
}
