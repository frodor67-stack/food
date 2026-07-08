import { Express } from 'express';
import { storage } from '../storage';
import { requireAuth } from '../middleware/auth.middleware';
import { requirePermission } from '../middleware/role.middleware';


/**
 * Location routes
 * Handles locations and pickup locations management
 */
export function registerLocationRoutes(app: Express) {

    // ============================================================================
    // LOCATIONS (Parent locations like "Office 1", "Factory")
    // ============================================================================

    /**
     * GET /api/locations
     * Get all locations
     */
    app.get('/api/locations', requireAuth, requirePermission(['organizations', 'organizations_view', 'locations_manage', 'reports']), async (req, res) => {
        try {
            const locations = await storage.getAllLocations();
            res.json(locations);
        } catch (error) {
            console.error("Get locations error:", error);
            res.status(500).json({ message: "Ошибка получения локаций" });
        }
    });

    /**
     * POST /api/locations
     * Create new location
     */
    app.post('/api/locations', requireAuth, requirePermission(['organizations', 'locations_manage']), async (req, res) => {
        try {
            const { name, address } = req.body;

            if (!name) {
                return res.status(400).json({ message: "Название обязательно" });
            }

            const location = await storage.createLocation({ name, address });
            res.json(location);
        } catch (error) {
            console.error("Create location error:", error);
            res.status(500).json({ message: "Ошибка создания локации" });
        }
    });

    /**
     * PUT /api/locations/:id
     * Update location
     */
    app.put('/api/locations/:id', requireAuth, requirePermission(['organizations', 'locations_manage']), async (req, res) => {
        try {
            const id = parseInt(req.params.id);
            const { name, address } = req.body;

            if (!name) {
                return res.status(400).json({ message: "Название обязательно" });
            }

            const location = await storage.updateLocation(id, { name, address });
            res.json(location);
        } catch (error) {
            console.error("Update location error:", error);
            res.status(500).json({ message: "Ошибка обновления локации" });
        }
    });

    /**
     * DELETE /api/locations/:id
     * Delete location
     */
    app.delete('/api/locations/:id', requireAuth, requirePermission(['organizations', 'locations_manage']), async (req, res) => {
        try {
            const id = parseInt(req.params.id);
            await storage.deleteLocation(id);
            res.json({ message: "Локация удалена" });
        } catch (error) {
            console.error("Delete location error:", error);
            res.status(500).json({ message: "Ошибка удаления локации" });
        }
    });

    // ============================================================================
    // PICKUP LOCATIONS (Specific points like "Canteen A", "Reception")
    // ============================================================================

    /**
     * GET /api/pickup-locations
     * Get all pickup locations
     */
    app.get('/api/pickup-locations', async (req, res) => {
        try {
            const pickupLocations = await storage.getAllPickupLocations();

            // Enrich with parent location info
            const enrichedPickupLocations = await Promise.all(
                pickupLocations.map(async (pl) => {
                    const location = pl.locationId
                        ? await storage.getLocationById(pl.locationId)
                        : null;

                    return {
                        ...pl,
                        locationName: location?.name || 'Unknown'
                    };
                })
            );

            res.json(enrichedPickupLocations);
        } catch (error) {
            console.error("Get pickup locations error:", error);
            res.status(500).json({ message: "Ошибка получения точек выдачи" });
        }
    });

    /**
     * POST /api/pickup-locations
     * Create new pickup location
     */
    app.post('/api/pickup-locations', requireAuth, requirePermission(['organizations', 'locations_manage']), async (req, res) => {
        try {
            const { name, locationId, active, isVisibleToUsers } = req.body;

            if (!name) {
                return res.status(400).json({ message: "Название обязательно" });
            }

            const pickupLocation = await storage.createPickupLocation({
                name,
                locationId: locationId ? parseInt(locationId) : undefined,
                active: active !== undefined ? active : true,
                isVisibleToUsers: isVisibleToUsers !== undefined ? isVisibleToUsers : true
            });

            res.json(pickupLocation);
        } catch (error) {
            console.error("Create pickup location error:", error);
            res.status(500).json({ message: "Ошибка создания точки выдачи" });
        }
    });

    /**
     * PUT /api/pickup-locations/:id
     * Update pickup location
     */
    app.put('/api/pickup-locations/:id', requireAuth, requirePermission(['organizations', 'locations_manage']), async (req, res) => {
        try {
            const id = parseInt(req.params.id);
            const { name, locationId, active, isVisibleToUsers } = req.body;

            if (!name) {
                return res.status(400).json({ message: "Название обязательно" });
            }

            const pickupLocation = await storage.updatePickupLocation(id, {
                name,
                locationId: locationId ? parseInt(locationId) : undefined,
                active: active !== undefined ? active : true,
                isVisibleToUsers: isVisibleToUsers !== undefined ? isVisibleToUsers : true
            });

            res.json(pickupLocation);
        } catch (error) {
            console.error("Update pickup location error:", error);
            res.status(500).json({ message: "Ошибка обновления точки выдачи" });
        }
    });

    /**
     * DELETE /api/pickup-locations/:id
     * Delete pickup location
     */
    app.delete('/api/pickup-locations/:id', requireAuth, requirePermission(['organizations', 'locations_manage']), async (req, res) => {
        try {
            const id = parseInt(req.params.id);
            await storage.deletePickupLocation(id);
            res.json({ message: "Точка выдачи удалена" });
        } catch (error) {
            console.error("Delete pickup location error:", error);
            res.status(500).json({ message: "Ошибка удаления точки выдачи" });
        }
    });
}
