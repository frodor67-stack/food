import { Express } from 'express';
import { storage } from '../storage';
import { requireAuth } from '../middleware/auth.middleware';
import { requirePermission } from '../middleware/role.middleware';


/**
 * Organization routes
 * Handles organization management
 */
export function registerOrganizationRoutes(app: Express) {

    /**
     * GET /api/organizations
     * Get all organizations
     */
    app.get('/api/organizations', requireAuth, requirePermission(['organizations', 'organizations_view', 'organizations_manage', 'reports']), async (req, res) => {
        try {
            const organizations = await storage.getAllOrganizations();
            res.json(organizations);
        } catch (error) {
            console.error("Get organizations error:", error);
            res.status(500).json({ message: "Ошибка получения организаций" });
        }
    });

    /**
     * GET /api/organizations/:id
     * Get organization by ID
     */
    app.get('/api/organizations/:id', async (req, res) => {
        try {
            const id = parseInt(req.params.id);
            const organization = await storage.getOrganizationById(id);

            if (!organization) {
                return res.status(404).json({ message: "Организация не найдена" });
            }

            res.json(organization);
        } catch (error) {
            console.error("Get organization error:", error);
            res.status(500).json({ message: "Ошибка получения организации" });
        }
    });

    /**
     * POST /api/organizations
     * Create new organization
     */
    app.post('/api/organizations', requireAuth, requirePermission(['organizations', 'organizations_manage']), async (req, res) => {
        try {
            const { name, code } = req.body;

            if (!name || !code) {
                return res.status(400).json({ message: "Название и код обязательны" });
            }

            const organization = await storage.createOrganization({ name, code });
            res.json(organization);
        } catch (error) {
            console.error("Create organization error:", error);
            res.status(500).json({ message: "Ошибка создания организации" });
        }
    });

    /**
     * PUT /api/organizations/:id
     * Update organization
     */
    app.put('/api/organizations/:id', requireAuth, requirePermission(['organizations', 'organizations_manage']), async (req, res) => {
        try {
            const id = parseInt(req.params.id);
            const { name, code } = req.body;

            if (!name || !code) {
                return res.status(400).json({ message: "Название и код обязательны" });
            }

            const organization = await storage.updateOrganization(id, { name, code });
            res.json(organization);
        } catch (error) {
            console.error("Update organization error:", error);
            res.status(500).json({ message: "Ошибка обновления организации" });
        }
    });

    /**
     * DELETE /api/organizations/:id
     * Delete organization
     */
    app.delete('/api/organizations/:id', requireAuth, requirePermission(['organizations', 'organizations_manage']), async (req, res) => {
        try {
            const id = parseInt(req.params.id);
            await storage.deleteOrganization(id);
            res.json({ message: "Организация удалена" });
        } catch (error) {
            console.error("Delete organization error:", error);
            res.status(500).json({ message: "Ошибка удаления организации" });
        }
    });
}
