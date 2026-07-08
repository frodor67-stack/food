import { Request, Response, NextFunction } from 'express';

/**
 * Middleware для проверки роли пользователя
 * @param roles - массив разрешенных ролей
 */
export const requireRole = (...roles: string[]) => {
    return (req: Request, res: Response, next: NextFunction) => {
        const userRole = req.headers['x-user-role'] as string;

        if (!userRole) {
            return res.status(401).json({ message: 'Требуется аутентификация' });
        }

        if (!roles.includes(userRole)) {
            return res.status(403).json({
                message: 'Доступ запрещен',
                requiredRoles: roles,
                userRole
            });
        }

        // Сохраняем роль для использования в роутах
        (req as any).userRole = userRole;
        next();
    };
};

/**
 * Middleware для проверки, что пользователь НЕ имеет указанные роли
 * Полезно для ограничения доступа админов к пользовательским endpoints
 */
export const excludeRole = (...roles: string[]) => {
    return (req: Request, res: Response, next: NextFunction) => {
        const userRole = req.headers['x-user-role'] as string;

        if (roles.includes(userRole)) {
            return res.status(403).json({
                message: 'Этот endpoint недоступен для вашей роли',
                userRole
            });
        }

        next();
    };
};

/**
 * Middleware для проверки наличия конкретного разрешения у админа
 * Также проверяет роль (должна быть admin)
 * @param permission - требуемое разрешение (orders, users, organizations, reports)
 */
export const requirePermission = (requiredResult: string | string[]) => {
    return async (req: Request, res: Response, next: NextFunction) => {
        // userId должен быть установлен auth.middleware
        const userId = (req as any).userId;
        const userRole = (req as any).userRole || req.headers['x-user-role'];

        if (!userId) {
            return res.status(401).json({ message: 'Требуется аутентификация' });
        }

        try {
            // Динамический импорт storage чтобы избежать циклических зависимостей
            const { storage } = await import('../storage');
            const user = await storage.getUser(userId);

            if (!user) {
                return res.status(401).json({ message: 'Пользователь не найден' });
            }

            // Если роль не админ (и не супер-админ), доступ к админским разделам запрещен
            // SUPERADMIN имеет полный доступ ко всему
            if (user.role === 'superadmin') {
                return next();
            }

            // Нормализуем требуемые права в массив
            const requiredPermissions = Array.isArray(requiredResult) ? requiredResult : [requiredResult];

            // Для обычных админов проверяем разрешения
            if (user.role === 'admin') {
                // Если массив прав пустой или undefined - считаем что прав нет (secure by default)

                const userPermissions = user.adminPermissions || [];

                // Проверяем, есть ли у пользователя ХОТЯ БЫ ОДНО из требуемых прав
                const hasPermission = requiredPermissions.some(permission =>
                    userPermissions.includes(permission)
                );

                if (hasPermission) {
                    return next();
                }
            } else if (user.role === 'supplier' && requiredPermissions.includes('reports')) {
                // Поставщикам разрешены только отчеты
                return next();
            } else if (user.role === 'accountant' && requiredPermissions.includes('reports')) {
                // Бухгалтерам разрешены только отчеты
                return next();
            }

            return res.status(403).json({
                message: 'Недостаточно прав для выполнения операции',
                requiredPermissions: requiredPermissions
            });

        } catch (error) {
            console.error('Permission check error:', error);
            res.status(500).json({ message: 'Ошибка проверки прав доступа' });
        }
    };
};
