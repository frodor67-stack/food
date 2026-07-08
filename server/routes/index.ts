import { Express } from 'express';
import { registerAuthRoutes } from './auth.routes';
import { registerUserRoutes } from './user.routes';
import { registerOrderRoutes } from './order.routes';
import { registerAdminRoutes } from './admin.routes';
import { registerOperatorRoutes } from './operator.routes';
import { registerAccountantRoutes } from './accountant.routes';
import { registerPasswordRoutes } from './password.routes';
import { registerOrganizationRoutes } from './organization.routes';
import { registerLocationRoutes } from './location.routes';
import { registerFtpRoutes } from './ftp.routes';
import { registerAuditRoutes } from './audit.routes';
import { registerSmtpRoutes } from './smtp.routes';
import { registerSuperAdminRoutes } from './superadmin.routes';
import { storage } from '../storage';

/**
 * Main router
 * Aggregates all route modules
 */
export function registerRoutes(app: Express) {
    // Register all route modules
    registerAuthRoutes(app);
    registerUserRoutes(app);
    registerOrderRoutes(app);
    registerAdminRoutes(app);
    registerOperatorRoutes(app);
    registerAccountantRoutes(app);
    registerPasswordRoutes(app);
    registerOrganizationRoutes(app);
    registerLocationRoutes(app);
    registerFtpRoutes(app);
    registerAuditRoutes(app);
    registerSmtpRoutes(app);
    registerSuperAdminRoutes(app);

    // Public system settings endpoint for maintenance check
    app.get("/api/system-settings", async (_req, res) => {
        try {
            const settings = await storage.getSystemSettings();
            res.json(settings);
        } catch (error: any) {
            res.status(500).json({ message: "Ошибка получения настроек" });
        }
    });

    return app;
}
