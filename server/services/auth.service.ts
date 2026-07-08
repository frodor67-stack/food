import { storage } from '../storage';
import { hashPassword, verifyPassword, isHashed } from './password.service';
import { generateEmployeeQRCode } from '../utils/qrCode';
import { logAuditAction } from '../utils/auditLogger';
import type { Request } from 'express';
import type { User, InsertUser } from '@shared/schema';

export interface LoginCredentials {
    username: string;
    password: string;
}

export interface LoginResult {
    success: boolean;
    user?: {
        id: number;
        username: string;
        role: string;
        organizationId: number | null;
        fullName: string | null;
        employeeId: string | null;
        qrCode: string | null;
        pickupLocationId?: number | null;
        pickupLocation?: string | null;
        allowedMealTypes?: string[];
        allowedLocationIds?: number[];
        adminPermissions?: string[];
        allowedOrganizationIds?: number[];
        allowedPickupLocationIds?: number[];
        supplierReportFormat?: string | null;
    };
    message: string;
}

export interface RegisterData extends InsertUser {
    password: string;
}

/**
 * Authentication Service
 * Handles user authentication, registration, and password management
 */
export class AuthService {
    /**
     * Register a new user
     */
    async register(userData: RegisterData): Promise<{ userId: number; message: string }> {
        // Check if user already exists
        const existingUser = await storage.getUserByUsername(userData.username);
        if (existingUser) {
            throw new Error('Пользователь уже существует');
        }

        // Hash password
        const hashedPassword = await hashPassword(userData.password);

        // Create user
        const user = await storage.createUser({
            ...userData,
            password: hashedPassword
        });

        return {
            userId: user.id,
            message: 'Пользователь создан'
        };
    }

    /**
     * Verify user credentials
     */
    async verifyCredentials(username: string, password: string): Promise<User | null> {
        const user = await storage.getUserByUsername(username);
        if (!user) {
            return null;
        }

        const passwordMatch = await verifyPassword(password, user.password);
        if (!passwordMatch) {
            return null;
        }

        return user;
    }

    /**
     * Migrate password from plain text to hashed (if needed)
     */
    async migratePasswordIfNeeded(user: User, plainPassword: string): Promise<User> {
        if (!isHashed(user.password)) {
            const hashedPassword = await hashPassword(plainPassword);
            return await storage.updateUser(user.id, { password: hashedPassword });
        }
        return user;
    }

    /**
     * Generate QR code for user if missing
     */
    async generateQRCodeIfMissing(user: User): Promise<User> {
        if (!user.qrCode && user.fullName && user.employeeId && user.organizationId) {
            const organization = await storage.getOrganizationById(user.organizationId);
            if (organization) {
                const qrCode = await generateEmployeeQRCode({
                    fullName: user.fullName,
                    employeeId: user.employeeId,
                    organization: organization.name
                });
                return await storage.updateUser(user.id, { qrCode });
            }
        }
        return user;
    }

    /**
     * Login for regular users
     */
    async loginUser(credentials: LoginCredentials, req: Request): Promise<LoginResult> {
        const { username, password } = credentials;

        // Verify credentials
        let user = await this.verifyCredentials(username, password);

        if (!user) {
            await logAuditAction(req, {
                username,
                action: 'login_failed',
                entityType: 'user',
                status: 'error',
                errorMessage: 'Неверные учетные данные'
            });
            return {
                success: false,
                message: 'Неверные учетные данные'
            };
        }

        // Check that this is a regular user (not admin)
        if (user.role === 'admin') {
            await logAuditAction(req, {
                userId: user.id,
                username: user.username,
                action: 'login_failed',
                entityType: 'user',
                status: 'error',
                errorMessage: 'Попытка входа администратора через пользовательский интерфейс'
            });
            return {
                success: false,
                message: 'Используйте вход для администраторов'
            };
        }

        // Migrate password if needed
        user = await this.migratePasswordIfNeeded(user, password);

        // Generate QR code if missing
        user = await this.generateQRCodeIfMissing(user);

        // Log successful login
        await logAuditAction(req, {
            userId: user.id,
            username: user.username,
            action: 'login',
            entityType: 'user',
            entityId: user.id
        });

        return {
            success: true,
            message: 'Успешный вход',
            user: {
                id: user.id,
                username: user.username,
                role: user.role,
                organizationId: user.organizationId,
                fullName: user.fullName,
                employeeId: user.employeeId,
                qrCode: user.qrCode
            }
        };
    }

    /**
     * Login for admins
     */
    async loginAdmin(credentials: LoginCredentials): Promise<LoginResult> {
        const { username, password } = credentials;

        // Verify credentials
        let user = await this.verifyCredentials(username, password);

        if (!user) {
            return {
                success: false,
                message: 'Неверные учетные данные'
            };
        }

        // Check that this is admin, supplier, or accountant
        if (user.role !== 'admin' && user.role !== 'supplier' && user.role !== 'accountant') {
            return {
                success: false,
                message: 'Доступ только для администраторов, поставщиков и бухгалтеров'
            };
        }

        // Migrate password if needed
        user = await this.migratePasswordIfNeeded(user, password);

        return {
            success: true,
            message: 'Успешный вход администратора',
            user: {
                id: user.id,
                username: user.username,
                role: user.role,
                organizationId: user.organizationId,
                fullName: user.fullName,
                employeeId: user.employeeId,
                qrCode: user.qrCode,
                adminPermissions: user.adminPermissions || [],
                allowedOrganizationIds: user.allowedOrganizationIds || [],
                allowedPickupLocationIds: user.allowedPickupLocationIds || [],
                supplierReportFormat: user.supplierReportFormat,
                allowedMealTypes: user.allowedMealTypes || []
            }
        };
    }

    /**
     * Login for operators
     */
    async loginOperator(credentials: LoginCredentials): Promise<LoginResult> {
        const { username, password } = credentials;

        // Verify credentials
        let user = await this.verifyCredentials(username, password);

        if (!user) {
            return {
                success: false,
                message: 'Неверные учетные данные'
            };
        }

        // Check that this is an operator
        if (user.role !== 'operator') {
            return {
                success: false,
                message: 'Доступ только для операторов'
            };
        }

        // Migrate password if needed
        user = await this.migratePasswordIfNeeded(user, password);

        // Get pickup location info
        let pickupLocation = null;
        if (user.pickupLocationId !== null && user.pickupLocationId !== undefined) {
            const location = await storage.getPickupLocationById(user.pickupLocationId);
            if (location) {
                pickupLocation = location.name;
            }
        }

        return {
            success: true,
            message: 'Успешный вход оператора',
            user: {
                id: user.id,
                username: user.username,
                role: user.role,
                organizationId: user.organizationId,
                pickupLocationId: user.pickupLocationId,
                pickupLocation: pickupLocation,
                fullName: user.fullName,
                employeeId: user.employeeId,
                qrCode: user.qrCode,
                allowedMealTypes: user.allowedMealTypes || [],
                allowedLocationIds: user.allowedLocationIds || []
            }
        };
    }

    /**
     * Check if user exists by employee ID
     */
    async checkUserExists(employeeId: string): Promise<{
        exists: boolean;
        needsPasswordSetup: boolean;
        user?: {
            id: number;
            fullName: string | null;
            employeeId: string | null;
            organizationId: number | null;
        };
    }> {
        if (!employeeId) {
            return { exists: false, needsPasswordSetup: false };
        }

        let user = await storage.getUserByEmployeeId(employeeId.trim());

        if (!user) {
            // Fallback: try to find by username
            user = await storage.getUserByUsername(employeeId.trim());
        }

        if (!user) {
            return { exists: false, needsPasswordSetup: false };
        }

        // Check if password is default (hashed or plain)
        const isDefault = await verifyPassword('123456', user.password);

        return {
            exists: true,
            needsPasswordSetup: isDefault,
            user: {
                id: user.id,
                fullName: user.fullName,
                employeeId: user.employeeId,
                organizationId: user.organizationId
            }
        };
    }

    /**
     * Check employee by ID and organization
     */
    async checkEmployee(employeeId: string, organizationId: number): Promise<{
        found: boolean;
        needsPasswordSetup: boolean;
        user?: {
            id: number;
            fullName: string | null;
            employeeId: string | null;
            organizationId: number | null;
        };
    }> {
        const users = await storage.getAllUsers();
        const user = users.find(u =>
            u.employeeId === employeeId &&
            u.organizationId === organizationId
        );

        if (!user) {
            return { found: false, needsPasswordSetup: false };
        }

        // Check if password is default
        const needsPasswordSetup = user.password === '123456';

        return {
            found: true,
            needsPasswordSetup,
            user: {
                id: user.id,
                fullName: user.fullName,
                employeeId: user.employeeId,
                organizationId: user.organizationId
            }
        };
    }
}

// Export singleton instance
export const authService = new AuthService();
