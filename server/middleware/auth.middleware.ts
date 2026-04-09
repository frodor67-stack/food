import { Request, Response, NextFunction } from 'express';

/**
 * Middleware для проверки аутентификации
 * Проверяет наличие x-user-id в заголовках
 */
export const requireAuth = (req: Request, res: Response, next: NextFunction) => {
    const userId = req.headers['x-user-id'];

    if (!userId) {
        return res.status(401).json({ message: 'Требуется аутентификация' });
    }

    // Сохраняем userId для использования в роутах
    (req as any).userId = parseInt(userId as string);
    next();
};

/**
 * Middleware для проверки аутентификации (опциональная)
 * Не требует обязательной аутентификации, но сохраняет userId если есть
 */
export const optionalAuth = (req: Request, res: Response, next: NextFunction) => {
    const userId = req.headers['x-user-id'];

    if (userId) {
        (req as any).userId = parseInt(userId as string);
    }

    next();
};
