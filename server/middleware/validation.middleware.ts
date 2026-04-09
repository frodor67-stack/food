import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { fromZodError } from 'zod-validation-error';

/**
 * Middleware для валидации тела запроса с использованием Zod схемы
 * @param schema - Zod схема для валидации
 */
export const validateBody = (schema: ZodSchema) => {
    return (req: Request, res: Response, next: NextFunction) => {
        try {
            schema.parse(req.body);
            next();
        } catch (error) {
            if (error instanceof ZodError) {
                return res.status(400).json({
                    status: 'error',
                    message: 'Ошибка валидации',
                    details: fromZodError(error).message
                });
            }
            next(error);
        }
    };
};

/**
 * Middleware для валидации параметров запроса
 */
export const validateParams = (schema: ZodSchema) => {
    return (req: Request, res: Response, next: NextFunction) => {
        try {
            schema.parse(req.params);
            next();
        } catch (error) {
            if (error instanceof ZodError) {
                return res.status(400).json({
                    status: 'error',
                    message: 'Неверные параметры запроса',
                    details: fromZodError(error).message
                });
            }
            next(error);
        }
    };
};

/**
 * Middleware для валидации query параметров
 */
export const validateQuery = (schema: ZodSchema) => {
    return (req: Request, res: Response, next: NextFunction) => {
        try {
            schema.parse(req.query);
            next();
        } catch (error) {
            if (error instanceof ZodError) {
                return res.status(400).json({
                    status: 'error',
                    message: 'Неверные query параметры',
                    details: fromZodError(error).message
                });
            }
            next(error);
        }
    };
};
