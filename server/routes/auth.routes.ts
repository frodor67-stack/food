import { Express } from 'express';
import { fromZodError } from 'zod-validation-error';
import { createUserWithPasswordSchema } from '@shared/schema';
import { storage } from '../storage';
import { generateEmployeeQRCode } from '../utils/qrCode';
import { logAuditAction } from '../utils/auditLogger';

/**
 * Authentication routes
 * Handles user registration and login for all roles
 */
export function registerAuthRoutes(app: Express) {

    // ============================================================================
    // REGISTRATION
    // ============================================================================

    /**
     * POST /api/register
     * Register a new user
     */
    app.post("/api/register", async (req, res) => {
        try {
            const userData = createUserWithPasswordSchema.parse(req.body);

            // Hash password before creating user
            const { hashPassword } = await import("../services/password.service");
            const hashedPassword = await hashPassword(userData.password);

            // Check if user already exists
            const existingUser = await storage.getUserByUsername(userData.username);
            if (existingUser) {
                return res.status(400).json({ message: "Пользователь уже существует" });
            }

            const user = await storage.createUser({
                ...userData,
                password: hashedPassword
            });

            res.json({ message: "Пользователь создан", userId: user.id });
        } catch (error: any) {
            if (error.name === "ZodError") {
                return res.status(400).json({ message: fromZodError(error).message });
            }
            res.status(500).json({ message: "Внутренняя ошибка сервера" });
        }
    });

    // ============================================================================
    // LOGIN ENDPOINTS
    // ============================================================================

    /**
     * POST /api/login
     * User login (regular users only, not admins)
     */
    app.post("/api/login", async (req, res) => {
        try {
            const { username, password } = req.body;

            if (!username || !password) {
                return res.status(400).json({ message: "Требуется имя пользователя и пароль" });
            }

            const { authService } = await import("../services/auth.service");
            const result = await authService.loginUser({ username, password }, req);

            if (!result.success) {
                return res.status(401).json({ message: result.message });
            }

            res.json({
                message: result.message,
                user: result.user
            });
        } catch (error) {
            res.status(500).json({ message: "Внутренняя ошибка сервера" });
        }
    });

    /**
     * POST /api/admin/login
     * Admin login (admin, supplier, accountant roles)
     */
    app.post("/api/admin/login", async (req, res) => {
        try {
            const { username, password } = req.body;

            if (!username || !password) {
                return res.status(400).json({ message: "Требуется имя пользователя и пароль" });
            }

            const { authService } = await import("../services/auth.service");
            const result = await authService.loginAdmin({ username, password });

            if (!result.success) {
                return res.status(401).json({ message: result.message });
            }

            res.json({
                message: result.message,
                user: result.user
            });
        } catch (error) {
            res.status(500).json({ message: "Внутренняя ошибка сервера" });
        }
    });

    /**
     * POST /api/operator/login
     * Operator login
     */
    app.post("/api/operator/login", async (req, res) => {
        try {
            const { username, password } = req.body;

            if (!username || !password) {
                return res.status(400).json({ message: "Требуется имя пользователя и пароль" });
            }

            const { authService } = await import("../services/auth.service");
            const result = await authService.loginOperator({ username, password });

            if (!result.success) {
                return res.status(401).json({ message: result.message });
            }

            res.json({
                message: result.message,
                user: result.user
            });
        } catch (error) {
            res.status(500).json({ message: "Внутренняя ошибка сервера" });
        }
    });

    /**
     * POST /api/superadmin/login
     * Superadmin login
     */
    app.post("/api/superadmin/login", async (req, res) => {
        try {
            const { username, password } = req.body;

            if (!username || !password) {
                return res.status(400).json({ message: "Требуется имя пользователя и пароль" });
            }

            const user = await storage.getUserByUsername(username);
            if (!user || user.password !== password) {
                return res.status(401).json({ message: "Неверные учетные данные" });
            }

            // Check that this is superadmin
            if (user.role !== 'superadmin') {
                return res.status(401).json({ message: "Доступ только для СуперАдминов" });
            }

            res.json({
                message: "Успешный вход СуперАдмина",
                user: {
                    id: user.id,
                    username: user.username,
                    role: user.role,
                    fullName: user.fullName,
                    organizationId: user.organizationId,
                    pickupLocationId: user.pickupLocationId
                }
            });
        } catch (error) {
            res.status(500).json({ message: "Внутренняя ошибка сервера" });
        }
    });

    // ============================================================================
    // USER CHECKS
    // ============================================================================

    /**
     * POST /api/check-user-exists
     * Check if user exists by employee ID
     */
    app.post("/api/check-user-exists", async (req, res) => {
        try {
            const { employeeId } = req.body;

            const { authService } = await import("../services/auth.service");
            const result = await authService.checkUserExists(employeeId);

            res.json(result);
        } catch (error) {
            console.error("Check user exists error:", error);
            res.json({ exists: false, needsPasswordSetup: false });
        }
    });

    /**
     * POST /api/check-employee
     * Check employee by ID and organization
     */
    app.post("/api/check-employee", async (req, res) => {
        try {
            const { employeeId, organizationId } = req.body;

            if (!employeeId) {
                return res.status(400).json({ message: "Требуется табельный номер" });
            }

            if (!organizationId) {
                return res.status(400).json({ message: "Требуется выбор организации" });
            }

            const { authService } = await import("../services/auth.service");
            const result = await authService.checkEmployee(employeeId, parseInt(organizationId));

            if (!result.found) {
                return res.status(404).json({
                    message: "Пользователь с таким табельным номером не найден в выбранной организации"
                });
            }

            res.json(result);
        } catch (error) {
            console.error("Check employee error:", error);
            res.status(500).json({ message: "Внутренняя ошибка сервера" });
        }
    });
}
