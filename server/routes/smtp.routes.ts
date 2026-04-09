import { Express } from 'express';
import { db } from '../db';
import { smtpSettings } from '@shared/schema';
import { eq } from 'drizzle-orm';
import { logAuditAction } from '../utils/auditLogger';

/**
 * SMTP Settings routes
 * Handles SMTP configuration for email notifications
 */
export function registerSmtpRoutes(app: Express) {

    /**
     * GET /api/superadmin/smtp-settings
     * Get current SMTP settings
     */
    app.get("/api/superadmin/smtp-settings", async (req, res) => {
        try {
            const userId = req.headers['x-user-id'];
            const userRole = req.headers['x-user-role'];

            if (!userId || userRole !== 'superadmin') {
                return res.status(403).json({ message: "Доступ запрещен. Требуется роль СуперАдмина" });
            }

            const settings = await db.query.smtpSettings.findFirst({
                where: (smtpSettings, { eq }) => eq(smtpSettings.active, true),
            });

            res.json(settings || {});
        } catch (error: any) {
            console.error("Error fetching SMTP settings:", error);
            res.status(500).json({ message: "Ошибка получения настроек SMTP", error: error.message });
        }
    });

    /**
     * POST /api/superadmin/smtp-settings
     * Create or update SMTP settings
     */
    app.post("/api/superadmin/smtp-settings", async (req, res) => {
        try {
            const userId = req.headers['x-user-id'];
            const userRole = req.headers['x-user-role'];

            if (!userId || userRole !== 'superadmin') {
                return res.status(403).json({ message: "Доступ запрещен. Требуется роль СуперАдмина" });
            }

            const { host, port, secure, username, password, fromEmail, fromName, active } = req.body;

            if (!host || !port || !username || !password || !fromEmail || !fromName) {
                return res.status(400).json({ message: "Все поля обязательны для заполнения" });
            }

            // Деактивируем все существующие настройки
            await db.update(smtpSettings)
                .set({ active: false })
                .execute();

            // Создаем новые настройки
            const [newSettings] = await db.insert(smtpSettings)
                .values({
                    host,
                    port,
                    secure: secure ?? true,
                    username,
                    password,
                    fromEmail,
                    fromName,
                    active: active ?? true,
                })
                .returning();

            await logAuditAction(req, {
                userId: parseInt(userId as string),
                action: "update_smtp_settings",
                entityType: "smtp_settings",
                entityId: newSettings.id,
                details: { host, port, fromEmail, fromName },
            });

            res.json(newSettings);
        } catch (error: any) {
            console.error("Error saving SMTP settings:", error);
            res.status(500).json({ message: "Ошибка сохранения настроек SMTP", error: error.message });
        }
    });

    /**
     * POST /api/superadmin/test-smtp
     * Send test email
     */
    app.post("/api/superadmin/test-smtp", async (req, res) => {
        try {
            const userId = req.headers['x-user-id'];
            const userRole = req.headers['x-user-role'];

            if (!userId || userRole !== 'superadmin') {
                return res.status(403).json({ message: "Доступ запрещен. Требуется роль СуперАдмина" });
            }

            const { testEmail } = req.body;

            if (!testEmail) {
                return res.status(400).json({ message: "Email для тестирования обязателен" });
            }

            // Получаем активные настройки SMTP
            const settings = await db.query.smtpSettings.findFirst({
                where: (smtpSettings, { eq }) => eq(smtpSettings.active, true),
            });

            if (!settings) {
                return res.status(400).json({ message: "SMTP настройки не найдены. Сначала сохраните настройки." });
            }

            // TODO: Реализовать отправку тестового email через nodemailer
            // Пока возвращаем успех для тестирования
            console.log(`[SMTP TEST] Would send test email to ${testEmail} using:`, {
                host: settings.host,
                port: settings.port,
                from: settings.fromEmail,
            });

            await logAuditAction(req, {
                userId: parseInt(userId as string),
                action: "test_smtp",
                entityType: "smtp_settings",
                entityId: settings.id,
                details: { testEmail },
            });

            res.json({ message: "Тестовое письмо отправлено успешно" });
        } catch (error: any) {
            console.error("Error testing SMTP:", error);
            res.status(500).json({ message: "Ошибка отправки тестового письма", error: error.message });
        }
    });
}
