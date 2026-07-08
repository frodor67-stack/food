import { Express } from 'express';
import { userService } from '../services/user.service';
import { requireAuth } from '../middleware/auth.middleware';
import { requirePermission } from '../middleware/role.middleware';


/**
 * User routes
 * Handles user management: CRUD, bulk operations
 */
export function registerUserRoutes(app: Express) {

    /**
     * GET /api/users
     * Get all users
     */
    app.get("/api/users", requireAuth, requirePermission('users'), async (req, res) => {
        try {
            const users = await userService.getAllUsers();
            res.json(users);
        } catch (error) {
            console.error("Get users error:", error);
            res.status(500).json({ message: "Ошибка получения пользователей" });
        }
    });

    /**
     * POST /api/users/bulk-upload
     * Bulk upload users
     */
    app.post("/api/users/bulk-upload", requireAuth, requirePermission('users'), async (req, res) => {
        try {
            const { users } = req.body;

            if (!Array.isArray(users) || users.length === 0) {
                return res.status(400).json({ message: "Некорректные данные" });
            }

            const result = await userService.bulkUploadUsers(users);

            res.json({
                message: "Загрузка завершена",
                details: result
            });
        } catch (error) {
            console.error("Bulk upload error:", error);
            res.status(500).json({ message: "Ошибка массовой загрузки" });
        }
    });

    /**
     * PUT /api/users/:id
     * Update user
     */
    app.put("/api/users/:id", requireAuth, requirePermission('users'), async (req, res) => {
        try {
            const userId = parseInt(req.params.id);
            const updateData = req.body;

            if (isNaN(userId)) {
                return res.status(400).json({ message: "Некорректный ID пользователя" });
            }

            const updatedUser = await userService.updateUser(userId, updateData);
            res.json(updatedUser);
        } catch (error) {
            console.error("Update user error:", error);
            res.status(500).json({ message: "Ошибка обновления пользователя" });
        }
    });

    /**
     * DELETE /api/users/:id
     * Delete user
     */
    app.delete("/api/users/:id", requireAuth, requirePermission('delete_users'), async (req, res) => {
        try {
            const userId = parseInt(req.params.id);

            if (isNaN(userId)) {
                return res.status(400).json({ message: "Некорректный ID пользователя" });
            }

            await userService.deleteUser(userId);
            res.json({ message: "Пользователь удален" });
        } catch (error: any) {
            console.error("Delete user error:", error);
            if (error instanceof Error && error.message.includes("история заказов")) {
                return res.status(400).json({ message: error.message });
            }
            res.status(500).json({ message: "Ошибка удаления пользователя" });
        }
    });

    /**
     * DELETE /api/users/bulk/employees
     * Bulk delete users by employee IDs
     */
    app.delete("/api/users/bulk/employees", requireAuth, requirePermission('delete_users'), async (req, res) => {
        try {
            const { employeeIds } = req.body;

            if (!Array.isArray(employeeIds) || employeeIds.length === 0) {
                return res.status(400).json({ message: "Не указаны ID сотрудников" });
            }

            const deletedCount = await userService.bulkDeleteUsers(employeeIds);
            res.json({ message: `Удалено пользователей: ${deletedCount}` });
        } catch (error) {
            console.error("Bulk delete error:", error);
            res.status(500).json({ message: "Ошибка массового удаления" });
        }
    });
}
