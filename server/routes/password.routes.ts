import { Express } from 'express';
import { storage } from '../storage';
import { generateEmployeeQRCode } from '../utils/qrCode';

/**
 * Password routes
 * Handles password changes for all roles
 */
export function registerPasswordRoutes(app: Express) {

    /**
     * POST /api/set-password
     * Set password for first-time login
     */
    app.post("/api/set-password", async (req, res) => {
        try {
            const { employeeId, newPassword } = req.body;

            console.log(`[SET-PASSWORD] Запрос на установку пароля для employeeId: ${employeeId}`);

            if (!employeeId || !newPassword) {
                return res.status(400).json({ message: "Требуется табельный номер и новый пароль" });
            }

            if (newPassword.length < 6) {
                return res.status(400).json({ message: "Пароль должен содержать минимум 6 символов" });
            }

            if (newPassword === "123456") {
                return res.status(400).json({ message: "Пароль не может быть \"123456\". Придумайте другой пароль" });
            }

            // Find user by employeeId
            const user = await storage.getUserByEmployeeId(employeeId);
            if (!user) {
                console.log(`[SET-PASSWORD] Пользователь с employeeId ${employeeId} не найден`);
                return res.status(404).json({ message: "Пользователь не найден" });
            }

            console.log(`[SET-PASSWORD] Найден пользователь: id=${user.id}, username=${user.username}, employeeId=${user.employeeId}`);

            // Hash new password
            const { hashPassword } = await import("../services/password.service");
            const hashedPassword = await hashPassword(newPassword);

            let updatedUser = await storage.updateUser(user.id, { password: hashedPassword });

            console.log(`[SET-PASSWORD] Пароль обновлен и хеширован`);

            // Verify password was hashed
            const verifyUser = await storage.getUserByEmployeeId(employeeId);

            if (verifyUser && !verifyUser.password.startsWith('$2')) {
                console.error(`[SET-PASSWORD] ОШИБКА: Пароль не хеширован!`);
                return res.status(500).json({ message: "Ошибка при сохранении пароля" });
            }

            // Generate QR code if missing
            if (!updatedUser.qrCode && updatedUser.fullName && updatedUser.employeeId && updatedUser.organizationId) {
                const organization = await storage.getOrganizationById(updatedUser.organizationId);
                if (organization) {
                    const qrCode = await generateEmployeeQRCode({
                        fullName: updatedUser.fullName,
                        employeeId: updatedUser.employeeId,
                        organization: organization.name
                    });
                    updatedUser = await storage.updateUser(updatedUser.id, { qrCode });
                }
            }

            res.json({
                success: true,
                message: "Пароль успешно установлен",
                user: {
                    id: updatedUser.id,
                    username: updatedUser.username,
                    role: updatedUser.role,
                    organizationId: updatedUser.organizationId,
                    fullName: updatedUser.fullName,
                    employeeId: updatedUser.employeeId,
                    qrCode: updatedUser.qrCode
                }
            });
        } catch (error) {
            console.error("Set password error:", error);
            res.status(500).json({ message: "Внутренняя ошибка сервера" });
        }
    });

    /**
     * POST /api/admin/change-password
     * Change admin password
     */
    app.post("/api/admin/change-password", async (req, res) => {
        try {
            const { username, currentPassword, newPassword } = req.body;

            if (!username || !currentPassword || !newPassword) {
                return res.status(400).json({ message: "Требуются все поля" });
            }

            if (newPassword.length < 6) {
                return res.status(400).json({ message: "Новый пароль должен быть не менее 6 символов" });
            }

            if (newPassword === "123456") {
                return res.status(400).json({ message: "Пароль не может быть \"123456\". Придумайте другой пароль" });
            }

            const user = await storage.getUserByUsername(username);
            if (!user) {
                return res.status(404).json({ message: "Пользователь не найден" });
            }

            if (user.role !== 'admin') {
                return res.status(403).json({ message: "Доступ только для администраторов" });
            }

            // Verify current password
            const { verifyPassword, hashPassword } = await import("../services/password.service");
            const passwordMatch = await verifyPassword(currentPassword, user.password);

            if (!passwordMatch) {
                return res.status(401).json({ message: "Неверный текущий пароль" });
            }

            // Hash new password
            const hashedPassword = await hashPassword(newPassword);
            await storage.updateUser(user.id, { password: hashedPassword });

            res.json({
                success: true,
                message: "Пароль успешно изменен"
            });
        } catch (error) {
            console.error("Change admin password error:", error);
            res.status(500).json({ message: "Внутренняя ошибка сервера" });
        }
    });

    /**
     * POST /api/user/change-password
     * Change user password
     */
    app.post("/api/user/change-password", async (req, res) => {
        try {
            const userId = req.headers['x-user-id'];
            const userRole = req.headers['x-user-role'];
            const { currentPassword, newPassword } = req.body;

            console.log(`[CHANGE-PASSWORD-USER] Запрос на смену пароля от userId: ${userId}`);

            if (!userId || userRole !== 'user') {
                return res.status(403).json({ message: "Доступ запрещен. Требуется роль пользователя" });
            }

            if (!currentPassword || !newPassword) {
                return res.status(400).json({ message: "Требуются все поля" });
            }

            if (newPassword.length < 6) {
                return res.status(400).json({ message: "Новый пароль должен быть не менее 6 символов" });
            }

            if (newPassword === "123456") {
                return res.status(400).json({ message: "Пароль не может быть \"123456\". Придумайте другой пароль" });
            }

            const user = await storage.getUser(parseInt(userId as string));
            if (!user) {
                console.log(`[CHANGE-PASSWORD-USER] Пользователь ${userId} не найден`);
                return res.status(404).json({ message: "Пользователь не найден" });
            }

            // Verify current password
            const { verifyPassword, hashPassword } = await import("../services/password.service");
            const passwordMatch = await verifyPassword(currentPassword, user.password);

            if (!passwordMatch) {
                console.log(`[CHANGE-PASSWORD-USER] Неверный текущий пароль для ${user.username}`);
                return res.status(401).json({ message: "Неверный текущий пароль" });
            }

            // Hash new password
            const hashedPassword = await hashPassword(newPassword);
            await storage.updateUser(user.id, { password: hashedPassword });

            console.log(`[CHANGE-PASSWORD-USER] Пароль изменен и хеширован для ${user.username}`);

            res.json({
                success: true,
                message: "Пароль успешно изменен"
            });
        } catch (error) {
            console.error("[CHANGE-PASSWORD-USER] Ошибка:", error);
            res.status(500).json({ message: "Внутренняя ошибка сервера" });
        }
    });

    /**
     * POST /api/operator/change-password
     * Change operator password
     */
    app.post("/api/operator/change-password", async (req, res) => {
        try {
            const userId = req.headers['x-user-id'];
            const userRole = req.headers['x-user-role'];
            const { currentPassword, newPassword } = req.body;

            if (!userId || userRole !== 'operator') {
                return res.status(403).json({ message: "Доступ запрещен. Требуется роль оператора" });
            }

            if (!currentPassword || !newPassword) {
                return res.status(400).json({ message: "Требуются все поля" });
            }

            if (newPassword.length < 6) {
                return res.status(400).json({ message: "Новый пароль должен быть не менее 6 символов" });
            }

            if (newPassword === "123456") {
                return res.status(400).json({ message: "Пароль не может быть \"123456\". Придумайте другой пароль" });
            }

            const user = await storage.getUser(parseInt(userId as string));
            if (!user) {
                return res.status(404).json({ message: "Пользователь не найден" });
            }

            if (user.role !== 'operator') {
                return res.status(403).json({ message: "Доступ только для операторов" });
            }

            // Verify current password
            const { verifyPassword, hashPassword } = await import("../services/password.service");
            const passwordMatch = await verifyPassword(currentPassword, user.password);

            if (!passwordMatch) {
                return res.status(401).json({ message: "Неверный текущий пароль" });
            }

            // Hash new password
            const hashedPassword = await hashPassword(newPassword);
            await storage.updateUser(user.id, { password: hashedPassword });

            res.json({
                success: true,
                message: "Пароль успешно изменен"
            });
        } catch (error) {
            console.error("Change operator password error:", error);
            res.status(500).json({ message: "Внутренняя ошибка сервера" });
        }
    });
}
