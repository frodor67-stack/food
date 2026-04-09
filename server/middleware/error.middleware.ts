import { Request, Response, NextFunction } from 'express';

/**
 * Класс для создания кастомных ошибок приложения
 */
export class AppError extends Error {
    constructor(
        public statusCode: number,
        public message: string,
        public isOperational: boolean = true
    ) {
        super(message);
        Object.setPrototypeOf(this, AppError.prototype);
    }
}

/**
 * Middleware для обработки ошибок
 * Должен быть последним middleware в цепочке
 */
export const errorHandler = (
    err: Error | AppError,
    req: Request,
    res: Response,
    next: NextFunction
) => {
    // Если это наша кастомная ошибка
    if (err instanceof AppError) {
        return res.status(err.statusCode).json({
            status: 'error',
            message: err.message
        });
    }

    // Логируем неожиданные ошибки
    console.error('[ERROR]', {
        message: err.message,
        stack: err.stack,
        url: req.url,
        method: req.method
    });

    // Возвращаем общую ошибку для неожиданных случаев
    res.status(500).json({
        status: 'error',
        message: 'Внутренняя ошибка сервера'
    });
};

/**
 * Middleware для обработки async ошибок
 * Оборачивает async функции и передает ошибки в errorHandler
 */
export const asyncHandler = (fn: Function) => {
    return (req: Request, res: Response, next: NextFunction) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
};
