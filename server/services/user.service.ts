import { storage } from '../storage';
import { hashPassword } from './password.service';
import { generateEmployeeQRCode } from '../utils/qrCode';
import type { User, InsertUser } from '@shared/schema';

export interface EnrichedUser extends User {
    organizationName: string;
    organizationCode: string;
}

export interface BulkUploadUserData {
    fullName: string;
    employeeId: string;
    organization?: string; // code or name
    role?: string;
}

export interface BulkUploadResult {
    created: number;
    updated: number;
    errors: string[];
}

/**
 * User Service
 * Handles user management operations
 */
export class UserService {

    /**
     * Get all users enriched with organization info
     */
    async getAllUsers(): Promise<EnrichedUser[]> {
        const users = await storage.getAllUsers();

        // Enrich with organization info
        const enrichedUsers = await Promise.all(users.map(async (user) => {
            const organization = user.organizationId
                ? await storage.getOrganizationById(user.organizationId)
                : null;

            return {
                ...user,
                organizationName: organization?.name || 'Unknown',
                organizationCode: organization?.code || 'Unknown'
            };
        }));

        return enrichedUsers;
    }

    /**
     * Get user by ID
     */
    async getUserById(id: number): Promise<User | undefined> {
        return await storage.getUser(id);
    }

    /**
     * Create a new user
     */
    async createUser(userData: InsertUser): Promise<User> {
        // Hash password if provided, otherwise use default
        let password = userData.password;
        if (!password) {
            password = await hashPassword("123456");
        } else {
            // Check if it needs hashing (simple check, ideally use isHashed)
            if (!password.startsWith('$2b$')) {
                password = await hashPassword(password);
            }
        }

        const user = await storage.createUser({
            ...userData,
            password
        });

        // Generate QR code if possible
        await this.regenerateQRCode(user.id);

        return await storage.getUser(user.id) as User;
    }

    /**
     * Update user
     */
    async updateUser(id: number, updateData: Partial<InsertUser>): Promise<User> {
        // If password is being updated, hash it
        if (updateData.password) {
            updateData.password = await hashPassword(updateData.password);
        }

        const updatedUser = await storage.updateUser(id, updateData);

        // If key fields changed, regenerate QR code
        if (updateData.fullName || updateData.employeeId || updateData.organizationId) {
            await this.regenerateQRCode(id);
        }

        return updatedUser;
    }

    /**
     * Delete user
     */
    async deleteUser(id: number): Promise<void> {
        const hasOrders = await storage.hasUserOrders(id);
        if (hasOrders) {
            throw new Error("Невозможно удалить пользователя. У него есть история заказов.");
        }
        await storage.deleteUser(id);
    }

    /**
     * Bulk delete users by employee IDs
     */
    async bulkDeleteUsers(employeeIds: string[]): Promise<number> {
        let deletedCount = 0;
        for (const empId of employeeIds) {
            const user = await storage.getUserByEmployeeId(empId);
            if (user) {
                const hasOrders = await storage.hasUserOrders(user.id);
                if (!hasOrders) {
                    await storage.deleteUser(user.id);
                    deletedCount++;
                }
            }
        }
        return deletedCount;
    }

    /**
     * Bulk upload users
     */
    async bulkUploadUsers(usersData: BulkUploadUserData[]): Promise<BulkUploadResult> {
        let createdCount = 0;
        let updatedCount = 0;
        let errors: string[] = [];

        const organizations = await storage.getAllOrganizations();

        for (const userData of usersData) {
            try {
                if (!userData.employeeId || !userData.fullName) {
                    errors.push(`Пропущен сотрудник: нет ID или имени`);
                    continue;
                }

                // Check if user exists
                const existingUser = await storage.getUserByEmployeeId(userData.employeeId);

                // Get organization
                let organizationId = null;
                if (userData.organization) {
                    // Try to find by code or name
                    const org = organizations.find(o => o.code === userData.organization || o.name === userData.organization);
                    if (org) {
                        organizationId = org.id;
                    }
                }

                if (existingUser) {
                    // Update
                    await storage.updateUser(existingUser.id, {
                        fullName: userData.fullName,
                        organizationId: organizationId || existingUser.organizationId,
                        role: userData.role || existingUser.role
                    });

                    // Regenerate QR if needed
                    await this.regenerateQRCode(existingUser.id);

                    updatedCount++;
                } else {
                    // Create
                    const hashedPassword = await hashPassword("123456");

                    const newUser = await storage.createUser({
                        username: `user_${userData.employeeId}`,
                        password: hashedPassword,
                        role: userData.role || 'user',
                        fullName: userData.fullName,
                        employeeId: userData.employeeId,
                        organizationId: organizationId
                    });

                    // Generate QR code
                    await this.regenerateQRCode(newUser.id);

                    createdCount++;
                }
            } catch (err: any) {
                errors.push(`Ошибка обработки ${userData.employeeId}: ${err.message}`);
            }
        }

        return {
            created: createdCount,
            updated: updatedCount,
            errors
        };
    }

    /**
     * Regenerate QR code for a user
     */
    private async regenerateQRCode(userId: number): Promise<void> {
        const user = await storage.getUser(userId);
        if (user && user.fullName && user.employeeId && user.organizationId) {
            const organization = await storage.getOrganizationById(user.organizationId);
            if (organization) {
                const qrCode = await generateEmployeeQRCode({
                    fullName: user.fullName,
                    employeeId: user.employeeId,
                    organization: organization.name
                });
                await storage.updateUser(user.id, { qrCode });
            }
        }
    }
}

export const userService = new UserService();
