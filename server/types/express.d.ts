// Расширение типов Express для добавления кастомных свойств в Request
declare global {
    namespace Express {
        interface Request {
            userId?: number;
            userRole?: string;
        }
    }
}

export { };
