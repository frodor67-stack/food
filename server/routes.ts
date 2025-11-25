import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertUserSchema, createUserWithPasswordSchema, insertSmtpSettingsSchema, insertEmailRecipientSchema, insertFtpSyncSettingsSchema, type Order, organizations, locations, pickupLocations, users, menuItems, orders, orderItems, smtpSettings, emailRecipients, auditLogs, ftpSyncSettings, syncLogs } from "@shared/schema";
import { fromZodError } from "zod-validation-error";
import { z } from "zod";
import { db } from "./db";
import { sql, eq } from "drizzle-orm";
import { generateEmployeeQRCode } from "./qr";
import { logAuditAction } from "./audit-logger";
import { performSync, testFtpConnection } from "./ftpSync";
import { updateFtpSchedule } from "./ftp-scheduler";

export async function registerRoutes(app: Express): Promise<Server> {
  // Validate database connection at startup
  try {
    console.log("Validating database connection...");
    await db.execute(sql`SELECT 1`);
    console.log("✓ Database connection successful");
  } catch (error: any) {
    console.error("✗ Database connection failed:", error.message);
    throw new Error(`Failed to connect to database: ${error.message}`);
  }

  // Health check endpoint for deployment monitoring
  app.get("/api/health", async (_req, res) => {
    try {
      // Test database connection
      await db.execute(sql`SELECT 1`);
      res.json({ 
        status: "healthy",
        timestamp: new Date().toISOString(),
        database: "connected"
      });
    } catch (error: any) {
      res.status(503).json({ 
        status: "unhealthy",
        timestamp: new Date().toISOString(),
        database: "disconnected",
        error: error.message
      });
    }
  });

  // Initialize production database with minimal data
  app.post("/api/init-database", async (req, res) => {
    try {
      const { secret } = req.body;
      
      // Simple security check
      if (secret !== "init-prod-2025") {
        return res.status(403).json({ message: "Неверный секретный ключ" });
      }

      // Insert admin user
      await db.execute(sql`
        INSERT INTO users (username, password, role, full_name, email, created_at)
        VALUES ('admin', 'admin123', 'admin', 'Системный администратор', 'admin@system.local', NOW())
        ON CONFLICT (username) DO NOTHING
      `);

      // Insert organizations
      await db.execute(sql`
        INSERT INTO organizations (name, code, active, created_at) VALUES
        ('ООО ИСК', 'ОООИСК', true, NOW()),
        ('OOO VEGA', 'OOOVEG', true, NOW()),
        ('Тест (Стройлогистика Турция)', 'ТЕСТСТРОЙЛ', true, NOW())
        ON CONFLICT (code) DO NOTHING
      `);

      // Insert global pickup locations only if they don't exist
      const locationNames = ['90VJA', 'Silifke OSB', '10UMX', 'Основная'];
      for (const locName of locationNames) {
        await db.execute(sql`
          INSERT INTO pickup_locations (name, active, created_at)
          SELECT ${locName}, true, NOW()
          WHERE NOT EXISTS (
            SELECT 1 FROM pickup_locations WHERE name = ${locName}
          )
        `);
      }

      // Insert test user
      await db.execute(sql`
        INSERT INTO users (username, password, role, organization_id, employee_id, full_name, created_at)
        SELECT 'ОООИСК-5522', '123456', 'user', o.id, '5522', 'Федосеенков Сергей Александрович', NOW()
        FROM organizations o WHERE o.code = 'ОООИСК'
        ON CONFLICT (username) DO NOTHING
      `);

      // Get counts
      const orgCount = await db.execute(sql`SELECT COUNT(*) as count FROM organizations`);
      const userCount = await db.execute(sql`SELECT COUNT(*) as count FROM users`);

      res.json({ 
        success: true,
        message: "База данных инициализирована",
        organizations: orgCount.rows[0]?.count || 0,
        users: userCount.rows[0]?.count || 0
      });
    } catch (error: any) {
      res.status(500).json({ 
        success: false,
        message: "Ошибка инициализации",
        error: error.message
      });
    }
  });
  // Регистрация нового пользователя
  app.post("/api/register", async (req, res) => {
    try {
      // Используем createUserWithPasswordSchema для валидации, которая запрещает пароль "123456"
      const userData = createUserWithPasswordSchema.parse(req.body);
      
      // Проверяем, существует ли уже пользователь
      const existingUser = await storage.getUserByUsername(userData.username);
      if (existingUser) {
        return res.status(400).json({ message: "Пользователь уже существует" });
      }

      const user = await storage.createUser(userData);
      res.json({ message: "Пользователь создан", userId: user.id });
    } catch (error: any) {
      if (error.name === "ZodError") {
        return res.status(400).json({ message: fromZodError(error).message });
      }
      res.status(500).json({ message: "Внутренняя ошибка сервера" });
    }
  });

  // Вход в систему для обычных пользователей
  app.post("/api/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({ message: "Требуется имя пользователя и пароль" });
      }

      // Ищем по username (очищенный табельный номер типа "3018")
      let user = await storage.getUserByUsername(username);
      if (!user || user.password !== password) {
        await logAuditAction(req, {
          username,
          action: "login_failed",
          entityType: "user",
          status: "error",
          errorMessage: "Неверные учетные данные",
        });
        return res.status(401).json({ message: "Неверные учетные данные" });
      }

      // Проверяем, что это обычный пользователь (не администратор)
      if (user.role === 'admin') {
        await logAuditAction(req, {
          userId: user.id,
          username: user.username,
          action: "login_failed",
          entityType: "user",
          status: "error",
          errorMessage: "Попытка входа администратора через пользовательский интерфейс",
        });
        return res.status(401).json({ message: "Используйте вход для администраторов" });
      }

      // Генерируем QR код, если его нет
      if (!user.qrCode && user.fullName && user.employeeId && user.organizationId) {
        const organization = await storage.getOrganizationById(user.organizationId);
        if (organization) {
          const qrCode = await generateEmployeeQRCode({
            fullName: user.fullName,
            employeeId: user.employeeId,
            organization: organization.name
          });
          user = await storage.updateUser(user.id, { qrCode });
        }
      }

      await logAuditAction(req, {
        userId: user.id,
        username: user.username,
        action: "login",
        entityType: "user",
        entityId: user.id,
      });

      res.json({ 
        message: "Успешный вход", 
        user: { 
          id: user.id, 
          username: user.username, 
          role: user.role,
          organizationId: user.organizationId,
          fullName: user.fullName,
          employeeId: user.employeeId,
          qrCode: user.qrCode
        } 
      });
    } catch (error) {
      res.status(500).json({ message: "Внутренняя ошибка сервера" });
    }
  });

  // Проверка существования пользователя для автоматического переключения кнопок
  app.post("/api/check-user-exists", async (req, res) => {
    try {
      const { employeeId } = req.body;
      
      if (!employeeId) {
        return res.json({ exists: false, needsPasswordSetup: false });
      }

      // Ищем пользователя по employeeId
      const user = await storage.getUserByEmployeeId(employeeId.trim());

      if (!user) {
        console.log(`[CHECK-USER] Пользователь с employeeId ${employeeId} не найден`);
        return res.json({ exists: false, needsPasswordSetup: false });
      }

      const needsPasswordSetup = user.password === "123456";
      
      console.log(`[CHECK-USER] employeeId=${employeeId}, пароль=${user.password}, needsPasswordSetup=${needsPasswordSetup}`);
      
      res.json({ 
        exists: true, 
        needsPasswordSetup,
        user: {
          id: user.id,
          fullName: user.fullName,
          employeeId: user.employeeId,
          organizationId: user.organizationId
        }
      });
    } catch (error) {
      console.error("Check user exists error:", error);
      res.json({ exists: false, needsPasswordSetup: false });
    }
  });

  // Проверка пользователя по табельному номеру
  app.post("/api/check-employee", async (req, res) => {
    try {
      const { employeeId, organizationId } = req.body;
      
      if (!employeeId) {
        return res.status(400).json({ message: "Требуется табельный номер" });
      }

      if (!organizationId) {
        return res.status(400).json({ message: "Требуется выбор организации" });
      }

      // Найти пользователя по табельному номеру И организации
      const users = await storage.getAllUsers();
      const user = users.find(u => 
        u.employeeId === employeeId && 
        u.organizationId === parseInt(organizationId)
      );

      if (!user) {
        return res.status(404).json({ 
          message: "Пользователь с таким табельным номером не найден в выбранной организации" 
        });
      }

      // Проверяем, нужна ли установка пароля (пароль по умолчанию "123456")
      const needsPasswordSetup = user.password === "123456";

      res.json({
        found: true,
        needsPasswordSetup,
        user: {
          id: user.id,
          fullName: user.fullName,
          employeeId: user.employeeId,
          organizationId: user.organizationId
        }
      });
    } catch (error) {
      console.error("Check employee error:", error);
      res.status(500).json({ message: "Внутренняя ошибка сервера" });
    }
  });

  // Установка нового пароля для пользователя
  app.post("/api/set-password", async (req, res) => {
    try {
      const { employeeId, newPassword } = req.body;
      
      console.log(`[SET-PASSWORD] Запрос на установку пароля для employeeId: ${employeeId}`);
      
      if (!employeeId || !newPassword) {
        return res.status(400).json({ message: "Требуется табельный номер и новый пароль" });
      }

      if (newPassword.length < 6) {
        return res.status(400).json({ message: "Пароль должен содержать минимум 6 символов" });
      }

      if (newPassword === "123456") {
        return res.status(400).json({ message: "Пароль не может быть \"123456\". Придумайте другой пароль" });
      }

      // Ищем пользователя по employeeId
      const user = await storage.getUserByEmployeeId(employeeId);
      if (!user) {
        console.log(`[SET-PASSWORD] Пользователь с employeeId ${employeeId} не найден`);
        return res.status(404).json({ message: "Пользователь не найден" });
      }

      console.log(`[SET-PASSWORD] Найден пользователь: id=${user.id}, username=${user.username}, employeeId=${user.employeeId}, текущий пароль=${user.password}`);

      // Обновляем пароль
      let updatedUser = await storage.updateUser(user.id, { password: newPassword });
      
      console.log(`[SET-PASSWORD] Пароль обновлен: новый пароль=${updatedUser.password}`);

      // Проверяем что пароль действительно изменился
      const verifyUser = await storage.getUser(user.id);
      console.log(`[SET-PASSWORD] Проверка после обновления: пароль в БД=${verifyUser?.password}`);
      
      if (verifyUser && verifyUser.password !== newPassword) {
        console.error(`[SET-PASSWORD] ОШИБКА: Пароль не сохранился! Ожидали: ${newPassword}, в БД: ${verifyUser.password}`);
        return res.status(500).json({ message: "Ошибка сохранения пароля" });
      }

      // Генерируем QR код, если его нет
      if (!updatedUser.qrCode && updatedUser.fullName && updatedUser.employeeId && updatedUser.organizationId) {
        const organization = await storage.getOrganizationById(updatedUser.organizationId);
        if (organization) {
          const qrCode = await generateEmployeeQRCode({
            fullName: updatedUser.fullName,
            employeeId: updatedUser.employeeId,
            organization: organization.name
          });
          updatedUser = await storage.updateUser(updatedUser.id, { qrCode });
        }
      }

      console.log(`[SET-PASSWORD] Пароль успешно установлен для пользователя ${updatedUser.username}`);

      res.json({ 
        message: "Пароль установлен успешно",
        user: { 
          id: updatedUser.id, 
          username: updatedUser.username, 
          role: updatedUser.role,
          organizationId: updatedUser.organizationId,
          fullName: updatedUser.fullName,
          employeeId: updatedUser.employeeId,
          qrCode: updatedUser.qrCode
        }
      });
    } catch (error) {
      console.error("[SET-PASSWORD] Ошибка:", error);
      res.status(500).json({ message: "Внутренняя ошибка сервера" });
    }
  });

  // Вход в систему для администраторов
  app.post("/api/admin/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({ message: "Требуется имя пользователя и пароль" });
      }

      const user = await storage.getUserByUsername(username);
      if (!user || user.password !== password) {
        return res.status(401).json({ message: "Неверные учетные данные" });
      }

      // Проверяем, что это администратор, поставщик или бухгалтер
      if (user.role !== 'admin' && user.role !== 'supplier' && user.role !== 'accountant') {
        return res.status(401).json({ message: "Доступ только для администраторов, поставщиков и бухгалтеров" });
      }

      res.json({ 
        message: "Успешный вход администратора", 
        user: { id: user.id, username: user.username, role: user.role } 
      });
    } catch (error) {
      res.status(500).json({ message: "Внутренняя ошибка сервера" });
    }
  });

  // Изменение пароля администратора
  app.post("/api/admin/change-password", async (req, res) => {
    try {
      const { username, currentPassword, newPassword } = req.body;
      
      if (!username || !currentPassword || !newPassword) {
        return res.status(400).json({ message: "Требуются все поля" });
      }

      if (newPassword.length < 6) {
        return res.status(400).json({ message: "Новый пароль должен быть не менее 6 символов" });
      }

      if (newPassword === "123456") {
        return res.status(400).json({ message: "Пароль не может быть \"123456\". Придумайте другой пароль" });
      }

      const user = await storage.getUserByUsername(username);
      if (!user) {
        return res.status(404).json({ message: "Пользователь не найден" });
      }

      if (user.role !== 'admin') {
        return res.status(403).json({ message: "Доступ только для администраторов" });
      }

      if (user.password !== currentPassword) {
        return res.status(401).json({ message: "Неверный текущий пароль" });
      }

      await storage.updateUser(user.id, { password: newPassword });

      res.json({ 
        success: true,
        message: "Пароль успешно изменен" 
      });
    } catch (error) {
      console.error("Change admin password error:", error);
      res.status(500).json({ message: "Внутренняя ошибка сервера" });
    }
  });

  // Изменение пароля пользователя
  app.post("/api/user/change-password", async (req, res) => {
    try {
      const userId = req.headers['x-user-id'];
      const userRole = req.headers['x-user-role'];
      const { currentPassword, newPassword } = req.body;
      
      console.log(`[CHANGE-PASSWORD-USER] Запрос на смену пароля от userId: ${userId}`);
      
      if (!userId || userRole !== 'user') {
        return res.status(403).json({ message: "Доступ запрещен. Требуется роль пользователя" });
      }

      if (!currentPassword || !newPassword) {
        return res.status(400).json({ message: "Требуются все поля" });
      }

      if (newPassword.length < 6) {
        return res.status(400).json({ message: "Новый пароль должен быть не менее 6 символов" });
      }

      if (newPassword === "123456") {
        return res.status(400).json({ message: "Пароль не может быть \"123456\". Придумайте другой пароль" });
      }

      const user = await storage.getUser(parseInt(userId as string));
      if (!user) {
        console.log(`[CHANGE-PASSWORD-USER] Пользователь ${userId} не найден`);
        return res.status(404).json({ message: "Пользователь не найден" });
      }

      console.log(`[CHANGE-PASSWORD-USER] Текущий пароль пользователя ${user.username}: ${user.password}`);

      if (user.password !== currentPassword) {
        console.log(`[CHANGE-PASSWORD-USER] Неверный текущий пароль для ${user.username}`);
        return res.status(401).json({ message: "Неверный текущий пароль" });
      }

      await storage.updateUser(user.id, { password: newPassword });
      
      // Проверяем что пароль изменился
      const verifyUser = await storage.getUser(user.id);
      console.log(`[CHANGE-PASSWORD-USER] Пароль изменен для ${user.username}. Новый пароль в БД: ${verifyUser?.password}`);

      res.json({ 
        success: true,
        message: "Пароль успешно изменен" 
      });
    } catch (error) {
      console.error("[CHANGE-PASSWORD-USER] Ошибка:", error);
      res.status(500).json({ message: "Внутренняя ошибка сервера" });
    }
  });

  // Вход в систему для операторов
  app.post("/api/operator/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({ message: "Требуется имя пользователя и пароль" });
      }

      const user = await storage.getUserByUsername(username);
      if (!user || user.password !== password) {
        return res.status(401).json({ message: "Неверные учетные данные" });
      }

      // Проверяем, что это оператор
      if (user.role !== 'operator') {
        return res.status(401).json({ message: "Доступ только для операторов" });
      }

      // Получаем информацию о месте выдачи
      let pickupLocation = null;
      if (user.pickupLocationId !== null && user.pickupLocationId !== undefined) {
        const location = await storage.getPickupLocationById(user.pickupLocationId);
        if (location) {
          pickupLocation = location.name;
        }
      }

      res.json({ 
        message: "Успешный вход оператора", 
        user: { 
          id: user.id, 
          username: user.username, 
          role: user.role,
          organizationId: user.organizationId,
          pickupLocationId: user.pickupLocationId,
          pickupLocation: pickupLocation,
          fullName: user.fullName,
          allowedMealTypes: user.allowedMealTypes || [],
          allowedLocationIds: user.allowedLocationIds || []
        } 
      });
    } catch (error) {
      res.status(500).json({ message: "Внутренняя ошибка сервера" });
    }
  });

  // Обновление профиля оператора (точка выдачи)
  app.put("/api/operator/profile", async (req, res) => {
    try {
      const userId = req.headers['x-user-id'];
      const userRole = req.headers['x-user-role'];
      
      if (!userId || userRole !== 'operator') {
        return res.status(403).json({ message: "Доступ запрещен. Требуется роль оператора" });
      }

      const { pickupLocationId } = req.body;
      
      if (pickupLocationId === null || pickupLocationId === undefined) {
        return res.status(400).json({ message: "Требуется указать точку выдачи" });
      }

      // Обновляем место выдачи оператора
      const updatedUser = await storage.updateUser(parseInt(userId as string), { 
        pickupLocationId: parseInt(pickupLocationId) 
      });
      
      // Получаем информацию о новом месте выдачи
      let pickupLocation = null;
      if (updatedUser.pickupLocationId !== null) {
        const location = await storage.getPickupLocationById(updatedUser.pickupLocationId);
        if (location) {
          pickupLocation = location.name;
        }
      }

      res.json({ 
        message: "Профиль обновлен успешно",
        user: {
          id: updatedUser.id,
          username: updatedUser.username,
          role: updatedUser.role,
          organizationId: updatedUser.organizationId,
          pickupLocationId: updatedUser.pickupLocationId,
          pickupLocation: pickupLocation,
          fullName: updatedUser.fullName,
          allowedMealTypes: updatedUser.allowedMealTypes || [],
          allowedLocationIds: updatedUser.allowedLocationIds || []
        }
      });
    } catch (error) {
      console.error("Error updating operator profile:", error);
      res.status(500).json({ message: "Ошибка обновления профиля" });
    }
  });

  // Изменение пароля оператора
  app.post("/api/operator/change-password", async (req, res) => {
    try {
      const userId = req.headers['x-user-id'];
      const userRole = req.headers['x-user-role'];
      const { currentPassword, newPassword } = req.body;
      
      if (!userId || userRole !== 'operator') {
        return res.status(403).json({ message: "Доступ запрещен. Требуется роль оператора" });
      }

      if (!currentPassword || !newPassword) {
        return res.status(400).json({ message: "Требуются все поля" });
      }

      if (newPassword.length < 6) {
        return res.status(400).json({ message: "Новый пароль должен быть не менее 6 символов" });
      }

      if (newPassword === "123456") {
        return res.status(400).json({ message: "Пароль не может быть \"123456\". Придумайте другой пароль" });
      }

      const user = await storage.getUser(parseInt(userId as string));
      if (!user) {
        return res.status(404).json({ message: "Пользователь не найден" });
      }

      if (user.password !== currentPassword) {
        return res.status(401).json({ message: "Неверный текущий пароль" });
      }

      await storage.updateUser(user.id, { password: newPassword });

      res.json({ 
        success: true,
        message: "Пароль успешно изменен" 
      });
    } catch (error) {
      console.error("Change operator password error:", error);
      res.status(500).json({ message: "Внутренняя ошибка сервера" });
    }
  });

  // Обновление разрешенных периодов выдачи оператора
  app.put("/api/operator/update-meal-types", async (req, res) => {
    try {
      const userId = req.headers['x-user-id'];
      const userRole = req.headers['x-user-role'];
      
      if (!userId || userRole !== 'operator') {
        return res.status(403).json({ message: "Доступ запрещен. Требуется роль оператора" });
      }

      const { allowedMealTypes } = req.body;
      
      if (!allowedMealTypes || !Array.isArray(allowedMealTypes)) {
        return res.status(400).json({ message: "Требуется массив разрешенных периодов выдачи" });
      }

      if (allowedMealTypes.length === 0) {
        return res.status(400).json({ message: "Необходимо выбрать хотя бы один период выдачи" });
      }

      // Валидация периодов
      const validMealTypes = ['breakfast', 'lunch', 'dinner', 'night'];
      const invalidTypes = allowedMealTypes.filter(type => !validMealTypes.includes(type));
      if (invalidTypes.length > 0) {
        return res.status(400).json({ message: "Некорректные типы периодов выдачи" });
      }

      // Обновляем разрешенные периоды оператора
      const updatedUser = await storage.updateUser(parseInt(userId as string), { 
        allowedMealTypes 
      });
      
      // Получаем информацию о месте выдачи
      let pickupLocation = null;
      if (updatedUser.pickupLocationId !== null) {
        const location = await storage.getPickupLocationById(updatedUser.pickupLocationId);
        if (location) {
          pickupLocation = location.name;
        }
      }

      res.json({ 
        message: "Периоды выдачи обновлены успешно",
        user: {
          id: updatedUser.id,
          username: updatedUser.username,
          role: updatedUser.role,
          organizationId: updatedUser.organizationId,
          pickupLocationId: updatedUser.pickupLocationId,
          pickupLocation: pickupLocation,
          fullName: updatedUser.fullName,
          allowedMealTypes: updatedUser.allowedMealTypes,
          allowedLocationIds: updatedUser.allowedLocationIds || []
        }
      });
    } catch (error) {
      console.error("Error updating operator meal types:", error);
      res.status(500).json({ message: "Ошибка обновления периодов выдачи" });
    }
  });

  // Получение заказов по точке выдачи для оператора
  app.get("/api/operator/orders", async (req, res) => {
    try {
      const userId = req.headers['x-user-id'];
      const userRole = req.headers['x-user-role'];
      const { pickupLocationId, status } = req.query;
      
      if (!userId || userRole !== 'operator') {
        return res.status(403).json({ message: "Доступ запрещен. Требуется роль оператора" });
      }

      if (!pickupLocationId) {
        return res.status(400).json({ message: "Требуется указать точку выдачи" });
      }

      // Получаем информацию об операторе для проверки разрешенных периодов и мест выдачи
      const operator = await storage.getUser(parseInt(userId as string));
      if (!operator) {
        return res.status(404).json({ message: "Оператор не найден" });
      }

      // Проверяем, имеет ли оператор доступ к данному месту выдачи через allowedLocationIds
      const requestedPickupLocationId = parseInt(pickupLocationId as string);
      const allowedLocationIds = operator.allowedLocationIds || [];
      
      if (allowedLocationIds.length > 0) {
        // Получаем место выдачи, чтобы проверить его locationId
        const pickupLocation = await storage.getPickupLocationById(requestedPickupLocationId);
        if (!pickupLocation) {
          return res.status(404).json({ message: "Место выдачи не найдено" });
        }
        
        // Проверяем, разрешено ли оператору работать с родительским местоположением этого места выдачи
        if (pickupLocation.locationId && !allowedLocationIds.includes(pickupLocation.locationId)) {
          return res.status(403).json({ 
            message: "Доступ запрещен. У вас нет прав на работу с этим местом выдачи" 
          });
        }
      }

      const { getTodayDate } = await import('./storage');
      const currentDate = getTodayDate();

      // Получаем разрешенные типы питания оператора (если не заданы, показываем все)
      const allowedMealTypes = operator.allowedMealTypes && operator.allowedMealTypes.length > 0 
        ? operator.allowedMealTypes 
        : ['breakfast', 'lunch', 'dinner', 'night'];

      // Получаем все заказы для данной точки выдачи и текущей даты
      const allOrders = await storage.getOrdersByPickupLocation(
        requestedPickupLocationId,
        status as string | undefined,
        currentDate,
        undefined // не фильтруем по mealType здесь, будем фильтровать вручную
      );

      // Фильтруем заказы по разрешенным периодам оператора
      const filteredOrders = allOrders.filter((order: Order) => 
        allowedMealTypes.includes(order.mealType)
      );

      res.json(filteredOrders);
    } catch (error) {
      console.error("Error fetching operator orders:", error);
      res.status(500).json({ message: "Ошибка получения заказов" });
    }
  });

  // Поиск заказов сотрудника для выдачи
  app.get("/api/operator/employee-orders/:employeeId", async (req, res) => {
    try {
      const userId = req.headers['x-user-id'];
      const userRole = req.headers['x-user-role'];
      const { employeeId } = req.params;
      const { pickupLocationId } = req.query;
      
      console.log(`[OPERATOR SEARCH] Searching for employee: "${employeeId}", pickupLocationId: ${pickupLocationId}`);
      
      if (!userId || userRole !== 'operator') {
        return res.status(403).json({ message: "Доступ запрещен. Требуется роль оператора" });
      }

      if (!employeeId || !pickupLocationId) {
        return res.status(400).json({ message: "Требуется ID сотрудника и точка выдачи" });
      }

      // Получаем информацию об операторе для проверки разрешенных периодов и мест выдачи
      const operator = await storage.getUser(parseInt(userId as string));
      if (!operator) {
        return res.status(404).json({ message: "Оператор не найден" });
      }

      // Проверяем, имеет ли оператор доступ к данному месту выдачи через allowedLocationIds
      const requestedPickupLocationId = parseInt(pickupLocationId as string);
      const allowedLocationIds = operator.allowedLocationIds || [];
      
      if (allowedLocationIds.length > 0) {
        // Получаем место выдачи, чтобы проверить его locationId
        const pickupLocation = await storage.getPickupLocationById(requestedPickupLocationId);
        if (!pickupLocation) {
          return res.status(404).json({ message: "Место выдачи не найдено" });
        }
        
        // Проверяем, разрешено ли оператору работать с родительским местоположением этого места выдачи
        if (pickupLocation.locationId && !allowedLocationIds.includes(pickupLocation.locationId)) {
          return res.status(403).json({ 
            message: "Доступ запрещен. У вас нет прав на работу с этим местом выдачи" 
          });
        }
      }

      // Нормализуем employeeId: удаляем ведущие нули
      const normalizedEmployeeId = employeeId.replace(/^0+/, '') || employeeId;
      console.log(`[OPERATOR SEARCH] Original: "${employeeId}", Normalized: "${normalizedEmployeeId}"`);
      
      // Находим сотрудника
      const user = await storage.getUserByEmployeeId(normalizedEmployeeId);
      console.log(`[OPERATOR SEARCH] User found:`, user ? `ID=${user.id}, name="${user.fullName}", employeeId="${user.employeeId}"` : 'NOT FOUND');
      
      if (!user) {
        return res.status(404).json({ message: "Сотрудник не найден" });
      }

      // Получаем активные заказы сотрудника для данной точки выдачи
      const allOrders = await storage.getEmployeeOrdersForPickup(user.id, parseInt(pickupLocationId as string));

      // Фильтруем заказы по разрешенным периодам оператора
      const allowedMealTypes = operator.allowedMealTypes && operator.allowedMealTypes.length > 0 
        ? operator.allowedMealTypes 
        : ['breakfast', 'lunch', 'dinner', 'night'];

      const filteredOrders = allOrders.filter((order: Order) => 
        allowedMealTypes.includes(order.mealType)
      );

      res.json({
        employee: {
          fullName: user.fullName,
          employeeId: user.employeeId,
          qrCode: user.qrCode
        },
        orders: filteredOrders
      });
    } catch (error) {
      console.error("Error fetching employee orders:", error);
      res.status(500).json({ message: "Ошибка получения заказов сотрудника" });
    }
  });

  // Выдача заказа (обновление статуса)
  app.post("/api/operator/issue-order/:orderId", async (req, res) => {
    try {
      const orderId = parseInt(req.params.orderId);
      const operatorId = parseInt(req.headers['x-user-id'] as string);
      
      const order = await storage.getOrderById(orderId);
      if (!order) {
        return res.status(404).json({ message: "Заказ не найден" });
      }

      if (order.status === 'picked_up') {
        return res.status(400).json({ message: "Заказ уже выдан" });
      }

      const updatedOrder = await storage.updateOrderStatus(orderId, 'picked_up');
      
      await logAuditAction(req, {
        userId: operatorId,
        action: "issue_order",
        entityType: "order",
        entityId: orderId,
        details: { orderUserId: order.userId, mealType: order.mealType },
      });
      
      res.json({ 
        message: "Заказ выдан успешно",
        order: updatedOrder
      });
    } catch (error) {
      console.error("Error issuing order:", error);
      res.status(500).json({ message: "Ошибка выдачи заказа" });
    }
  });

  // Сводный отчет для оператора по разрешенным местоположениям
  app.post("/api/operator/reports/summary", async (req, res) => {
    try {
      const operatorId = parseInt(req.headers['x-user-id'] as string);
      const operator = await storage.getUser(operatorId);

      if (!operator || operator.role !== 'operator') {
        return res.status(403).json({ message: "Доступ запрещен" });
      }

      const { startDate, endDate, date } = req.body;
      // Поддержка старого формата с одной датой
      const reportStartDate = startDate || date || new Date().toISOString().split('T')[0];
      const reportEndDate = endDate || date || new Date().toISOString().split('T')[0];

      // Определяем разрешенные типы заказов
      const allowedMealTypes = operator.allowedMealTypes && operator.allowedMealTypes.length > 0
        ? operator.allowedMealTypes
        : ['breakfast', 'lunch', 'dinner', 'night'];

      // Получаем все заказы
      const allOrders = await storage.getAllOrders();
      const allLocations = await storage.getAllLocations();
      const allPickupLocations = await storage.getAllPickupLocations();

      // Определяем разрешенные места выдачи на основе allowedLocationIds
      let allowedPickupLocationIds: number[] = [];
      
      if (operator.allowedLocationIds && operator.allowedLocationIds.length > 0) {
        // Находим все pickup locations, принадлежащие разрешенным locations
        allowedPickupLocationIds = allPickupLocations
          .filter(pl => pl.locationId && operator.allowedLocationIds!.includes(pl.locationId))
          .map(pl => pl.id);
      } else {
        // Если нет ограничений, используем все активные места выдачи
        allowedPickupLocationIds = allPickupLocations.filter(pl => pl.active).map(pl => pl.id);
      }

      // Обогащаем заказы информацией
      const enrichedOrders = await Promise.all(
        allOrders.map(async (order) => {
          const user = await storage.getUser(order.userId);
          const organization = user?.organizationId 
            ? await storage.getOrganizationById(user.organizationId)
            : null;
          const pickupLocation = await storage.getPickupLocationById(order.pickupLocationId);
          const location = pickupLocation?.locationId 
            ? allLocations.find(loc => loc.id === pickupLocation.locationId)
            : null;
          
          return {
            ...order,
            user: user ? {
              id: user.id,
              fullName: user.fullName,
              employeeId: user.employeeId,
            } : null,
            organization: organization ? {
              id: organization.id,
              name: organization.name,
              code: organization.code,
            } : null,
            pickupLocation: pickupLocation ? {
              id: pickupLocation.id,
              name: pickupLocation.name,
              locationId: pickupLocation.locationId,
            } : null,
            location: location ? {
              id: location.id,
              name: location.name,
              address: location.address,
            } : null,
          };
        })
      );

      // Фильтруем заказы
      let filteredOrders = enrichedOrders.filter(order => {
        const orderDate = new Date(order.date).toISOString().split('T')[0];
        
        // Фильтр по диапазону дат
        if (orderDate < reportStartDate || orderDate > reportEndDate) {
          return false;
        }

        // Фильтр по разрешенным местам выдачи
        if (!allowedPickupLocationIds.includes(order.pickupLocationId)) {
          return false;
        }

        // Фильтр по разрешенным типам заказов
        if (!allowedMealTypes.includes(order.mealType)) {
          return false;
        }

        return true;
      });

      // Группируем заказы по местоположениям и точкам выдачи
      const locationMap = new Map<number | string, {
        id: number | string;
        name: string;
        pickupLocations: Map<string, {
          name: string;
          total: number;
          lunchRussian: number;
          lunchTurkish: number;
          dinnerRussian: number;
          dinnerTurkish: number;
          breakfastRussian: number;
          breakfastTurkish: number;
          nightRussian: number;
          nightTurkish: number;
          totalRussian: number;
          totalTurkish: number;
        }>;
      }>();

      // Подсчитываем заказы
      filteredOrders.forEach(order => {
        const locationKey = order.location ? order.location.id : 'no-location';
        const locationName = order.location ? order.location.name : 'Без местоположения';

        if (!locationMap.has(locationKey)) {
          locationMap.set(locationKey, {
            id: locationKey,
            name: locationName,
            pickupLocations: new Map(),
          });
        }

        const location = locationMap.get(locationKey)!;
        const pickupKey = order.pickupLocation ? order.pickupLocation.name : 'Неизвестно';

        if (!location.pickupLocations.has(pickupKey)) {
          location.pickupLocations.set(pickupKey, {
            name: pickupKey,
            total: 0,
            lunchRussian: 0,
            lunchTurkish: 0,
            dinnerRussian: 0,
            dinnerTurkish: 0,
            breakfastRussian: 0,
            breakfastTurkish: 0,
            nightRussian: 0,
            nightTurkish: 0,
            totalRussian: 0,
            totalTurkish: 0,
          });
        }

        const pickupLoc = location.pickupLocations.get(pickupKey)!;
        pickupLoc.total++;
        
        const isRussian = !order.menuLanguage || order.menuLanguage === 'russian';
        const isTurkish = order.menuLanguage === 'turkish';

        if (order.mealType === 'lunch') {
          if (isRussian) {
            pickupLoc.lunchRussian++;
            pickupLoc.totalRussian++;
          }
          if (isTurkish) {
            pickupLoc.lunchTurkish++;
            pickupLoc.totalTurkish++;
          }
        } else if (order.mealType === 'dinner') {
          if (isRussian) {
            pickupLoc.dinnerRussian++;
            pickupLoc.totalRussian++;
          }
          if (isTurkish) {
            pickupLoc.dinnerTurkish++;
            pickupLoc.totalTurkish++;
          }
        } else if (order.mealType === 'breakfast') {
          if (isRussian) {
            pickupLoc.breakfastRussian++;
            pickupLoc.totalRussian++;
          }
          if (isTurkish) {
            pickupLoc.breakfastTurkish++;
            pickupLoc.totalTurkish++;
          }
        } else if (order.mealType === 'night') {
          if (isRussian) {
            pickupLoc.nightRussian++;
            pickupLoc.totalRussian++;
          }
          if (isTurkish) {
            pickupLoc.nightTurkish++;
            pickupLoc.totalTurkish++;
          }
        }
      });

      // Формируем итоговую структуру
      const locations = Array.from(locationMap.values()).map(loc => {
        const pickupLocations = Array.from(loc.pickupLocations.values());
        
        const subtotal = pickupLocations.reduce((acc, pl) => ({
          total: acc.total + pl.total,
          lunchRussian: acc.lunchRussian + pl.lunchRussian,
          lunchTurkish: acc.lunchTurkish + pl.lunchTurkish,
          dinnerRussian: acc.dinnerRussian + pl.dinnerRussian,
          dinnerTurkish: acc.dinnerTurkish + pl.dinnerTurkish,
          breakfastRussian: acc.breakfastRussian + pl.breakfastRussian,
          breakfastTurkish: acc.breakfastTurkish + pl.breakfastTurkish,
          nightRussian: acc.nightRussian + pl.nightRussian,
          nightTurkish: acc.nightTurkish + pl.nightTurkish,
          totalRussian: acc.totalRussian + pl.totalRussian,
          totalTurkish: acc.totalTurkish + pl.totalTurkish,
        }), { total: 0, lunchRussian: 0, lunchTurkish: 0, dinnerRussian: 0, dinnerTurkish: 0, breakfastRussian: 0, breakfastTurkish: 0, nightRussian: 0, nightTurkish: 0, totalRussian: 0, totalTurkish: 0 });

        return {
          id: loc.id,
          name: loc.name,
          pickupLocations,
          subtotal,
        };
      });

      // Подсчитываем общий итог
      const grandTotal = locations.reduce((acc, loc) => ({
        total: acc.total + loc.subtotal.total,
        lunchRussian: acc.lunchRussian + loc.subtotal.lunchRussian,
        lunchTurkish: acc.lunchTurkish + loc.subtotal.lunchTurkish,
        dinnerRussian: acc.dinnerRussian + loc.subtotal.dinnerRussian,
        dinnerTurkish: acc.dinnerTurkish + loc.subtotal.dinnerTurkish,
        breakfastRussian: acc.breakfastRussian + loc.subtotal.breakfastRussian,
        breakfastTurkish: acc.breakfastTurkish + loc.subtotal.breakfastTurkish,
        nightRussian: acc.nightRussian + loc.subtotal.nightRussian,
        nightTurkish: acc.nightTurkish + loc.subtotal.nightTurkish,
        totalRussian: acc.totalRussian + loc.subtotal.totalRussian,
        totalTurkish: acc.totalTurkish + loc.subtotal.totalTurkish,
      }), { total: 0, lunchRussian: 0, lunchTurkish: 0, dinnerRussian: 0, dinnerTurkish: 0, breakfastRussian: 0, breakfastTurkish: 0, nightRussian: 0, nightTurkish: 0, totalRussian: 0, totalTurkish: 0 });

      res.json({
        meta: {
          generatedAt: new Date().toISOString(),
          period: { startDate: reportStartDate, endDate: reportEndDate },
          totalOrders: filteredOrders.length,
          filters: {
            mealTypes: allowedMealTypes,
            pickupLocationIds: allowedPickupLocationIds,
          },
        },
        locations,
        grandTotal,
      });
    } catch (error) {
      console.error("Operator summary report error:", error);
      res.status(500).json({ message: "Ошибка формирования сводного отчета" });
    }
  });

  // Детальный отчет для оператора по текущему периоду и месту выдачи
  app.post("/api/operator/reports/detailed", async (req, res) => {
    try {
      const operatorId = parseInt(req.headers['x-user-id'] as string);
      const operator = await storage.getUser(operatorId);

      if (!operator || operator.role !== 'operator') {
        return res.status(403).json({ message: "Доступ запрещен" });
      }

      const { startDate, endDate, date, mealType, pickupLocationId } = req.body;
      // Поддержка старого формата с одной датой
      const reportStartDate = startDate || date || new Date().toISOString().split('T')[0];
      const reportEndDate = endDate || date || new Date().toISOString().split('T')[0];

      if (!pickupLocationId) {
        return res.status(400).json({ message: "Укажите место выдачи" });
      }

      // Определяем текущий период, если не указан
      let currentMealType = mealType;
      if (!currentMealType) {
        const now = new Date();
        const hours = now.getHours();
        
        if (hours >= 7 && hours < 11) {
          currentMealType = 'breakfast';
        } else if (hours >= 11 && hours < 17) {
          currentMealType = 'lunch';
        } else if (hours >= 17 && hours < 22) {
          currentMealType = 'dinner';
        } else {
          currentMealType = 'night';
        }
      }

      // Проверяем, разрешен ли этот тип заказов оператору
      const allowedMealTypes = operator.allowedMealTypes && operator.allowedMealTypes.length > 0
        ? operator.allowedMealTypes
        : ['breakfast', 'lunch', 'dinner', 'night'];

      if (!allowedMealTypes.includes(currentMealType)) {
        return res.status(403).json({ message: "Доступ к этому периоду выдачи запрещен" });
      }

      // Проверяем, разрешено ли выбранное место выдачи
      const allPickupLocations = await storage.getAllPickupLocations();
      const requestedPickupLocation = allPickupLocations.find(pl => pl.id === parseInt(pickupLocationId));
      
      if (!requestedPickupLocation) {
        return res.status(404).json({ message: "Место выдачи не найдено" });
      }

      // Проверяем разрешения по местоположениям
      if (operator.allowedLocationIds && operator.allowedLocationIds.length > 0) {
        if (!requestedPickupLocation.locationId || !operator.allowedLocationIds.includes(requestedPickupLocation.locationId)) {
          return res.status(403).json({ message: "Доступ к этому месту выдачи запрещен" });
        }
      }

      // Получаем заказы
      const allOrders = await storage.getAllOrders();

      // Обогащаем заказы информацией
      const enrichedOrders = await Promise.all(
        allOrders.map(async (order) => {
          const user = await storage.getUser(order.userId);
          const organization = user?.organizationId 
            ? await storage.getOrganizationById(user.organizationId)
            : null;
          const pickupLocation = await storage.getPickupLocationById(order.pickupLocationId);
          
          return {
            id: order.id,
            organization: organization?.name || 'Неизвестно',
            organizationCode: organization?.code || '',
            location: pickupLocation?.name || 'Неизвестно',
            employeeId: user?.employeeId || '',
            employeeName: user?.fullName || '',
            mealType: order.mealType,
            date: order.date,
            status: order.status,
            totalAmount: '0',
            createdAt: order.createdAt,
            deliveryTime: order.deliveryTime,
            menuLanguage: order.menuLanguage || 'russian',
          };
        })
      );

      // Фильтруем заказы
      const filteredOrders = enrichedOrders.filter(order => {
        const orderDate = new Date(order.date).toISOString().split('T')[0];
        
        return (orderDate >= reportStartDate && orderDate <= reportEndDate) &&
               order.mealType === currentMealType &&
               allOrders.find(o => o.id === order.id)?.pickupLocationId === parseInt(pickupLocationId);
      });

      res.json({
        meta: {
          generatedAt: new Date().toISOString(),
          period: { startDate: reportStartDate, endDate: reportEndDate },
          totalRecords: filteredOrders.length,
          filters: {
            mealType: currentMealType,
            pickupLocationId: parseInt(pickupLocationId),
          },
        },
        data: filteredOrders,
      });
    } catch (error) {
      console.error("Operator detailed report error:", error);
      res.status(500).json({ message: "Ошибка формирования детального отчета" });
    }
  });

  // Оператор - Отчет по организациям
  app.post("/api/operator/reports/organization-summary", async (req, res) => {
    try {
      const userId = req.headers['x-user-id'];
      const userRole = req.headers['x-user-role'];
      
      if (!userId || userRole !== 'operator') {
        return res.status(403).json({ message: "Доступ запрещен" });
      }

      const operator = await storage.getUser(parseInt(userId as string));
      if (!operator || operator.role !== 'operator') {
        return res.status(403).json({ message: "Доступ запрещен" });
      }

      const { startDate, endDate, date } = req.body;
      // Поддержка старого формата с одной датой
      const reportStartDate = startDate || date || new Date().toISOString().split('T')[0];
      const reportEndDate = endDate || date || new Date().toISOString().split('T')[0];

      // Определяем разрешенные типы заказов
      const allowedMealTypes = operator.allowedMealTypes && operator.allowedMealTypes.length > 0
        ? operator.allowedMealTypes
        : ['breakfast', 'lunch', 'dinner', 'night'];

      // Определяем разрешенные места выдачи
      const allPickupLocations = await storage.getAllPickupLocations();
      let allowedPickupLocationIds: number[] = [];

      if (operator.allowedLocationIds && operator.allowedLocationIds.length > 0) {
        // Фильтруем места выдачи по разрешенным локациям
        const filteredByLocation = allPickupLocations.filter(pl => 
          pl.locationId && operator.allowedLocationIds!.includes(pl.locationId)
        );
        allowedPickupLocationIds = filteredByLocation.map(pl => pl.id);
      } else {
        // Если нет ограничений по локациям, берем все места выдачи
        allowedPickupLocationIds = allPickupLocations.map(pl => pl.id);
      }

      // Если есть ограничения по конкретным местам выдачи, применяем их
      if (operator.allowedPickupLocationIds && operator.allowedPickupLocationIds.length > 0) {
        allowedPickupLocationIds = allowedPickupLocationIds.filter(id =>
          operator.allowedPickupLocationIds!.includes(id)
        );
      }

      // Получаем все заказы
      const allOrders = await storage.getAllOrders();

      // Получаем организации
      const allOrganizations = await storage.getAllOrganizations();

      // Обогащаем заказы информацией о пользователях и организациях
      const enrichedOrders = await Promise.all(
        allOrders.map(async (order) => {
          const user = await storage.getUser(order.userId);
          const organization = user?.organizationId 
            ? allOrganizations.find(org => org.id === user.organizationId)
            : null;
          
          return {
            ...order,
            user: user ? {
              id: user.id,
              fullName: user.fullName,
              employeeId: user.employeeId,
              organizationId: user.organizationId
            } : null,
            organization: organization ? {
              id: organization.id,
              name: organization.name,
              code: organization.code
            } : null
          };
        })
      );

      // Фильтруем заказы
      const filteredOrders = enrichedOrders.filter(order => {
        const orderDate = new Date(order.date).toISOString().split('T')[0];
        
        // Фильтр по диапазону дат
        if (orderDate < reportStartDate || orderDate > reportEndDate) {
          return false;
        }

        // Фильтр по разрешенным местам выдачи
        if (!allowedPickupLocationIds.includes(order.pickupLocationId)) {
          return false;
        }

        // Фильтр по разрешенным типам блюд
        if (!allowedMealTypes.includes(order.mealType)) {
          return false;
        }

        return true;
      });

      // Группируем данные по организациям
      const organizationMap = new Map<number | string, {
        id: number | string;
        name: string;
        code: string;
        breakfastRussian: number;
        breakfastTurkish: number;
        lunchRussian: number;
        lunchTurkish: number;
        dinnerRussian: number;
        dinnerTurkish: number;
        nightRussian: number;
        nightTurkish: number;
        totalRussian: number;
        totalTurkish: number;
        total: number;
      }>();

      // Подсчитываем заказы по организациям
      filteredOrders.forEach(order => {
        const orgKey = order.organization ? order.organization.id : 'no-organization';
        const orgName = order.organization ? order.organization.name : 'Без организации';
        const orgCode = order.organization ? order.organization.code : 'N/A';

        // Инициализируем организацию если её нет
        if (!organizationMap.has(orgKey)) {
          organizationMap.set(orgKey, {
            id: orgKey,
            name: orgName,
            code: orgCode,
            breakfastRussian: 0,
            breakfastTurkish: 0,
            lunchRussian: 0,
            lunchTurkish: 0,
            dinnerRussian: 0,
            dinnerTurkish: 0,
            nightRussian: 0,
            nightTurkish: 0,
            totalRussian: 0,
            totalTurkish: 0,
            total: 0
          });
        }

        const org = organizationMap.get(orgKey)!;
        
        // Определяем язык меню (по умолчанию russian)
        const menuLanguage = order.menuLanguage || 'russian';

        // Увеличиваем счетчики по типу блюда И языку меню
        org.total++;
        if (order.mealType === 'breakfast') {
          if (menuLanguage === 'turkish') {
            org.breakfastTurkish++;
            org.totalTurkish++;
          } else {
            org.breakfastRussian++;
            org.totalRussian++;
          }
        } else if (order.mealType === 'lunch') {
          if (menuLanguage === 'turkish') {
            org.lunchTurkish++;
            org.totalTurkish++;
          } else {
            org.lunchRussian++;
            org.totalRussian++;
          }
        } else if (order.mealType === 'dinner') {
          if (menuLanguage === 'turkish') {
            org.dinnerTurkish++;
            org.totalTurkish++;
          } else {
            org.dinnerRussian++;
            org.totalRussian++;
          }
        } else if (order.mealType === 'night') {
          if (menuLanguage === 'turkish') {
            org.nightTurkish++;
            org.totalTurkish++;
          } else {
            org.nightRussian++;
            org.totalRussian++;
          }
        }
      });

      // Формируем итоговую структуру данных
      const organizations = Array.from(organizationMap.values()).sort((a, b) => {
        if (typeof a.name === 'string' && typeof b.name === 'string') {
          return a.name.localeCompare(b.name, 'ru');
        }
        return 0;
      });

      // Подсчитываем общий итог
      const grandTotal = organizations.reduce((acc, org) => ({
        total: acc.total + org.total,
        breakfastRussian: acc.breakfastRussian + org.breakfastRussian,
        breakfastTurkish: acc.breakfastTurkish + org.breakfastTurkish,
        lunchRussian: acc.lunchRussian + org.lunchRussian,
        lunchTurkish: acc.lunchTurkish + org.lunchTurkish,
        dinnerRussian: acc.dinnerRussian + org.dinnerRussian,
        dinnerTurkish: acc.dinnerTurkish + org.dinnerTurkish,
        nightRussian: acc.nightRussian + org.nightRussian,
        nightTurkish: acc.nightTurkish + org.nightTurkish,
        totalRussian: acc.totalRussian + org.totalRussian,
        totalTurkish: acc.totalTurkish + org.totalTurkish
      }), { 
        total: 0, 
        breakfastRussian: 0, 
        breakfastTurkish: 0, 
        lunchRussian: 0, 
        lunchTurkish: 0, 
        dinnerRussian: 0, 
        dinnerTurkish: 0, 
        nightRussian: 0, 
        nightTurkish: 0,
        totalRussian: 0,
        totalTurkish: 0
      });

      res.json({
        startDate: reportStartDate,
        endDate: reportEndDate,
        organizations,
        grandTotal,
        totalOrders: filteredOrders.length,
        meta: {
          generatedAt: new Date().toISOString(),
          period: { startDate: reportStartDate, endDate: reportEndDate },
          filters: {
            mealTypes: allowedMealTypes,
            pickupLocationIds: allowedPickupLocationIds,
          },
        }
      });

    } catch (error: any) {
      console.error("Operator organization report error:", error);
      res.status(500).json({ message: "Ошибка формирования отчета по организациям", error: error.message });
    }
  });

  // ==================== SuperAdmin Routes ====================
  
  // Вход в систему для СуперАдмина
  app.post("/api/superadmin/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({ message: "Требуется имя пользователя и пароль" });
      }

      const user = await storage.getUserByUsername(username);
      if (!user || user.password !== password) {
        return res.status(401).json({ message: "Неверные учетные данные" });
      }

      // Проверяем, что это СуперАдмин
      if (user.role !== 'superadmin') {
        return res.status(401).json({ message: "Доступ только для СуперАдминов" });
      }

      res.json({ 
        message: "Успешный вход СуперАдмина", 
        user: { 
          id: user.id, 
          username: user.username, 
          role: user.role,
          fullName: user.fullName,
          organizationId: user.organizationId,
          pickupLocationId: user.pickupLocationId
        } 
      });
    } catch (error) {
      res.status(500).json({ message: "Внутренняя ошибка сервера" });
    }
  });

  // Получение всех пользователей системы
  app.get("/api/superadmin/users", async (req, res) => {
    try {
      // Проверка роли из headers
      const userId = req.headers['x-user-id'];
      const userRole = req.headers['x-user-role'];
      
      if (!userId || userRole !== 'superadmin') {
        return res.status(403).json({ message: "Доступ запрещен. Требуется роль СуперАдмина" });
      }
      
      // Дополнительная проверка - пользователь с таким ID действительно существует и является superadmin
      const user = await storage.getUser(parseInt(userId as string));
      if (!user || user.role !== 'superadmin') {
        return res.status(403).json({ message: "Доступ запрещен. Требуется роль СуперАдмина" });
      }
      
      const allUsers = await storage.getAllUsers();

      // ДИАГНОСТИКА - добавьте эти строки
      const sampleUser = allUsers.find(u => u.role === 'operator');
      if (sampleUser) {
        console.log('[GET USERS] Sample operator:', {
          id: sampleUser.id,
          username: sampleUser.username,
          allowedLocationIds: sampleUser.allowedLocationIds,
          allowedMealTypes: sampleUser.allowedMealTypes,
        });
      }
      
      // Обогащаем данные пользователей информацией об организациях
      const usersWithOrgs = await Promise.all(
        allUsers.map(async (user) => {
          let organization = null;
          let pickupLocation = null;
          
          if (user.organizationId) {
            organization = await storage.getOrganizationById(user.organizationId);
            
            if (user.pickupLocationId !== null && user.pickupLocationId !== undefined) {
              const location = await storage.getPickupLocationById(user.pickupLocationId);
              pickupLocation = location?.name || null;
            }
          }
          
          return {
            ...user,
            organizationName: organization?.name || null,
            pickupLocation: pickupLocation
          };
        })
      );
      
      res.json(usersWithOrgs);
    } catch (error) {
      console.error("Error fetching all users:", error);
      res.status(500).json({ message: "Ошибка получения пользователей" });
    }
  });

  // Создание нового пользователя (любого типа)
  app.post("/api/superadmin/users", async (req, res) => {
    try {
      // Проверка роли из headers
      const userId = req.headers['x-user-id'];
      const userRole = req.headers['x-user-role'];
      
      if (!userId || userRole !== 'superadmin') {
        return res.status(403).json({ message: "Доступ запрещен. Требуется роль СуперАдмина" });
      }
      
      // Дополнительная проверка - пользователь с таким ID действительно существует и является superadmin
      const user = await storage.getUser(parseInt(userId as string));
      if (!user || user.role !== 'superadmin') {
        return res.status(403).json({ message: "Доступ запрещен. Требуется роль СуперАдмина" });
      }
      
      const userData = req.body;
      
      if (!userData.username || !userData.password || !userData.role) {
        return res.status(400).json({ message: "Требуются username, password и role" });
      }

      // Проверяем, не существует ли пользователь
      const existingUser = await storage.getUserByUsername(userData.username);
      if (existingUser) {
        return res.status(400).json({ message: "Пользователь с таким именем уже существует" });
      }

      const newUser = await storage.createUser(userData);
      
      await logAuditAction(req, {
        userId: parseInt(userId as string),
        action: "create_user",
        entityType: "user",
        entityId: newUser.id,
        details: { username: newUser.username, role: newUser.role },
      });
      
      res.json({ 
        message: "Пользователь создан успешно",
        user: newUser
      });
    } catch (error) {
      console.error("Error creating user:", error);
      res.status(500).json({ message: "Ошибка создания пользователя" });
    }
  });

  // Обновление пользователя
  app.put("/api/superadmin/users/:id", async (req, res) => {
    try {
      // Проверка роли из headers
      const requestUserId = req.headers['x-user-id'];
      const userRole = req.headers['x-user-role'];
      
      if (!requestUserId || userRole !== 'superadmin') {
        return res.status(403).json({ message: "Доступ запрещен. Требуется роль СуперАдмина" });
      }
      
      // Дополнительная проверка - пользователь с таким ID действительно существует и является superadmin
      const user = await storage.getUser(parseInt(requestUserId as string));
      if (!user || user.role !== 'superadmin') {
        return res.status(403).json({ message: "Доступ запрещен. Требуется роль СуперАдмина" });
      }
      
      const userId = parseInt(req.params.id);
      const userData = req.body;
      
      // Логируем данные для отладки
      console.log('[UPDATE USER] User ID:', userId);
      console.log('[UPDATE USER] Request data:', JSON.stringify(userData, null, 2));
      console.log('[UPDATE USER] allowedLocationIds:', userData.allowedLocationIds);
      
      // Обновляем пользователя
      const updatedUser = await storage.updateUser(userId, userData);
      
      console.log('[UPDATE USER] Updated user:', JSON.stringify({
        id: updatedUser.id,
        username: updatedUser.username,
        role: updatedUser.role,
        allowedLocationIds: updatedUser.allowedLocationIds,
        allowedMealTypes: updatedUser.allowedMealTypes,
      }, null, 2));
      
      await logAuditAction(req, {
        userId: parseInt(requestUserId as string),
        action: "update_user",
        entityType: "user",
        entityId: userId,
        details: { username: updatedUser.username, role: updatedUser.role },
      });
      
      res.json({ 
        message: "Пользователь обновлен успешно",
        user: updatedUser
      });
    } catch (error) {
      console.error("Error updating user:", error);
      res.status(500).json({ message: "Ошибка обновления пользователя" });
    }
  });

  // Удаление пользователя
  app.delete("/api/superadmin/users/:id", async (req, res) => {
    try {
      // Проверка роли из headers
      const requestUserId = req.headers['x-user-id'];
      const userRole = req.headers['x-user-role'];
      
      if (!requestUserId || userRole !== 'superadmin') {
        return res.status(403).json({ message: "Доступ запрещен. Требуется роль СуперАдмина" });
      }
      
      // Дополнительная проверка - пользователь с таким ID действительно существует и является superadmin
      const user = await storage.getUser(parseInt(requestUserId as string));
      if (!user || user.role !== 'superadmin') {
        return res.status(403).json({ message: "Доступ запрещен. Требуется роль СуперАдмина" });
      }
      
      const userId = parseInt(req.params.id);
      
      // Получаем информацию о пользователе для логирования
      const userToDelete = await storage.getUser(userId);
      
      // Удаляем пользователя вместе с его заказами
      await storage.deleteUserWithOrders(userId);
      
      await logAuditAction(req, {
        userId: parseInt(requestUserId as string),
        action: "delete_user",
        entityType: "user",
        entityId: userId,
        details: { username: userToDelete?.username, role: userToDelete?.role },
      });
      
      res.json({ message: "Пользователь удален успешно" });
    } catch (error) {
      console.error("Error deleting user:", error);
      res.status(500).json({ message: "Ошибка удаления пользователя" });
    }
  });

  // Получение меню
  app.get("/api/menu", async (req, res) => {
    try {
      const menuItems = await storage.getAllMenuItems();
      res.json(menuItems);
    } catch (error) {
      res.status(500).json({ message: "Ошибка получения меню" });
    }
  });

  // Сохранение предпочитаемого меню пользователя
  app.post("/api/user/preferred-menu", async (req, res) => {
    try {
      const userId = req.headers['x-user-id'];
      const { preferredMenu } = req.body;
      
      if (!userId) {
        return res.status(401).json({ message: "Не авторизован" });
      }

      if (!preferredMenu || !['russian', 'turkish'].includes(preferredMenu)) {
        return res.status(400).json({ message: "Некорректное значение меню" });
      }

      const user = await storage.getUser(Number(userId));
      if (!user) {
        return res.status(404).json({ message: "Пользователь не найден" });
      }

      await storage.updateUser(Number(userId), { preferredMenu });
      res.json({ message: "Предпочтение сохранено" });
    } catch (error) {
      console.error("Error saving preferred menu:", error);
      res.status(500).json({ message: "Ошибка сохранения предпочтения" });
    }
  });

  // Создание заказа
  app.post("/api/orders", async (req, res) => {
    try {
      const { userId, mealType, menuLanguage, pickupLocationId, date, notes } = req.body;
      
      if (!userId || !mealType || !pickupLocationId || !date) {
        return res.status(400).json({ message: "Все поля обязательны" });
      }

      // Проверяем ограничение по времени для заказов на текущий день
      const orderDate = new Date(date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      orderDate.setHours(0, 0, 0, 0);
      
      // Если заказ на сегодня
      if (orderDate.getTime() === today.getTime()) {
        const currentHour = new Date().getHours();
        const currentMinute = new Date().getMinutes();
        const currentTimeInMinutes = currentHour * 60 + currentMinute;
        const cutoffTimeInMinutes = 8 * 60; // 8:00 утра
        
        if (currentTimeInMinutes >= cutoffTimeInMinutes) {
          return res.status(400).json({ 
            message: "Заказ на текущий день можно сделать только до 8:00 утра. Пожалуйста, выберите другую дату." 
          });
        }
      }

      // Проверяем на наличие дубликата заказа
      const existingOrder = await storage.checkDuplicateOrder(userId, date, mealType);
      if (existingOrder) {
        return res.status(400).json({ 
          message: "Вы уже создали заказ на этот день и тип питания. Дублирование заказов не допускается." 
        });
      }

      const order = await storage.createOrder({
        userId,
        mealType,
        menuLanguage: menuLanguage || 'russian',
        pickupLocationId,
        date,
        status: "confirmed",
        totalAmount: "0",
        deliveryTime: new Date(date),
        notes: notes || null
      });

      await logAuditAction(req, {
        userId,
        action: "create_order",
        entityType: "order",
        entityId: order.id,
        details: { mealType, pickupLocationId, date },
      });

      res.json({ message: "Заказ создан", orderId: order.id });
    } catch (error) {
      console.error("Order creation error:", error);
      res.status(500).json({ message: "Ошибка создания заказа" });
    }
  });

  // Получение заказов пользователя
  app.get("/api/orders/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const orders = await storage.getUserOrders(userId);
      res.json(orders);
    } catch (error) {
      res.status(500).json({ message: "Ошибка получения заказов" });
    }
  });

  // Изменение места выдачи заказа
  app.patch("/api/orders/:orderId/pickup-location", async (req, res) => {
    try {
      const orderId = parseInt(req.params.orderId);
      const { pickupLocationId } = req.body;
      
      if (!pickupLocationId) {
        return res.status(400).json({ message: "Место выдачи обязательно" });
      }

      // Проверяем существование места выдачи
      const pickupLocation = await storage.getPickupLocationById(pickupLocationId);
      if (!pickupLocation) {
        return res.status(400).json({ message: "Указанное место выдачи не найдено" });
      }

      // Получаем заказ для проверки
      const order = await storage.getOrderById(orderId);
      if (!order) {
        return res.status(404).json({ message: "Заказ не найден" });
      }

      // Проверяем ограничение по времени - можно изменить только до 8:00 утра дня выдачи заказа
      const orderDate = new Date(order.date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      orderDate.setHours(0, 0, 0, 0);
      
      // Запрещаем изменение заказов за прошедшие дни
      if (orderDate.getTime() < today.getTime()) {
        return res.status(400).json({ 
          message: "Нельзя изменить место выдачи для заказов за прошедшие дни." 
        });
      }
      
      // Для заказа на сегодня проверяем, что текущее время до 8:00
      if (orderDate.getTime() === today.getTime()) {
        const currentHour = new Date().getHours();
        const currentMinute = new Date().getMinutes();
        const currentTimeInMinutes = currentHour * 60 + currentMinute;
        const cutoffTimeInMinutes = 8 * 60; // 8:00 утра
        
        if (currentTimeInMinutes >= cutoffTimeInMinutes) {
          return res.status(400).json({ 
            message: "Место выдачи можно изменить только до 8:00 утра дня выдачи заказа." 
          });
        }
      }
      
      // Для будущих заказов изменения разрешены в любое время

      // Обновляем место выдачи
      const updatedOrder = await storage.updateOrderPickupLocation(orderId, pickupLocationId);
      res.json({ message: "Место выдачи обновлено", order: updatedOrder });
    } catch (error) {
      console.error("Update pickup location error:", error);
      res.status(500).json({ message: "Ошибка обновления места выдачи" });
    }
  });

  // Удаление заказа
  app.delete("/api/orders/:orderId", async (req, res) => {
    try {
      const orderId = parseInt(req.params.orderId);
      const userId = req.headers['x-user-id'];

      if (!userId) {
        return res.status(401).json({ message: "Требуется авторизация" });
      }

      // Получаем текущего пользователя
      const currentUser = await storage.getUser(parseInt(userId as string));
      if (!currentUser) {
        return res.status(401).json({ message: "Пользователь не найден" });
      }

      // Получаем заказ для проверки
      const order = await storage.getOrderById(orderId);
      if (!order) {
        return res.status(404).json({ message: "Заказ не найден" });
      }

      // Нельзя удалять уже выданные заказы (для всех пользователей, включая админов)
      if (order.status === 'picked_up') {
        return res.status(400).json({ message: "Нельзя удалить уже выданный заказ" });
      }

      // Проверяем права доступа
      const isAdmin = currentUser.role === 'admin' || currentUser.role === 'superadmin';
      const isOwner = order.userId === currentUser.id;

      if (!isAdmin && !isOwner) {
        return res.status(403).json({ message: "Недостаточно прав для удаления этого заказа" });
      }

      // Пользователи могут удалять только свои подтвержденные заказы (статус 'confirmed')
      // Админы могут удалять любые заказы (но не picked_up - проверка выше)
      if (!isAdmin && order.status !== 'confirmed') {
        return res.status(403).json({ message: "Можно удалить только подтвержденные заказы" });
      }

      // Проверяем временное ограничение - можно удалить только до 8:00 утра дня выдачи заказа
      const orderDate = new Date(order.date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      orderDate.setHours(0, 0, 0, 0);
      
      // Запрещаем удаление заказов за прошедшие дни
      if (orderDate.getTime() < today.getTime()) {
        return res.status(400).json({ 
          message: "Нельзя удалить заказ за прошедший день" 
        });
      }
      
      // Для заказа на сегодня проверяем, что текущее время до 8:00
      if (orderDate.getTime() === today.getTime()) {
        const currentHour = new Date().getHours();
        const currentMinute = new Date().getMinutes();
        const currentTimeInMinutes = currentHour * 60 + currentMinute;
        const cutoffTimeInMinutes = 8 * 60; // 8:00 утра
        
        if (currentTimeInMinutes >= cutoffTimeInMinutes) {
          return res.status(400).json({ 
            message: "Заказ можно удалить только до 8:00 утра дня выдачи" 
          });
        }
      }

      // Для будущих заказов удаление разрешено в любое время

      // Удаляем заказ
      await storage.deleteOrder(orderId);

      // Логируем действие
      await logAuditAction(req, {
        userId: currentUser.id,
        action: "delete_order",
        entityType: "order",
        entityId: orderId,
        details: { 
          orderId, 
          mealType: order.mealType, 
          date: order.date,
          status: order.status,
          deletedBy: isAdmin ? 'admin' : 'user'
        },
      });

      res.json({ message: "Заказ успешно удален" });
    } catch (error) {
      console.error("Delete order error:", error);
      res.status(500).json({ message: "Ошибка удаления заказа" });
    }
  });

  // Получение списка пользователей
  app.get("/api/users", async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      res.status(500).json({ message: "Внутренняя ошибка сервера" });
    }
  });

  // Массовая загрузка пользователей из JSON
  app.post("/api/users/bulk-upload", async (req, res) => {
    try {
      const usersData = req.body;
      
      if (!Array.isArray(usersData)) {
        return res.status(400).json({ message: "Данные должны быть массивом" });
      }

      // Фильтруем дубли по коду сотрудника, оставляем только первое вхождение
      // Записи без кода оставляем для валидации
      const seenCodes = new Set<string>();
      const uniqueUsersData = usersData.filter((userData) => {
        const code = userData.ФизическоеЛицоКод;
        if (!code) {
          return true; // Оставляем записи без кода для валидации
        }
        // Нормализуем код: trim + uppercase для корректного определения дублей
        const normalizedCode = String(code).trim().toUpperCase();
        if (seenCodes.has(normalizedCode)) {
          return false; // Отфильтровываем дубль
        }
        seenCodes.add(normalizedCode);
        return true;
      });

      const results = {
        success: 0,
        errors: 0,
        duplicates: usersData.length - uniqueUsersData.length, // Дубли в файле
        duplicatesInDb: 0, // Дубли с БД
        organizations: { created: 0, existing: 0 },
        details: [] as Array<{ user: string; error?: string; status?: string }>
      };

      for (const userData of uniqueUsersData) {
        try {
          const { Организация, ФИО, ФизическоеЛицоКод } = userData;
          
          if (!ФизическоеЛицоКод || !Организация || !ФИО) {
            results.errors++;
            (results.details as any[]).push({
              user: ФизическоеЛицоКод || "неизвестно",
              error: "Отсутствуют обязательные поля"
            });
            continue;
          }

          // Создаем или находим организацию
          let organization = await storage.getOrganizationByName(Организация);
          if (!organization) {
            // Создаем код организации из названия
            const orgCode = Организация.replace(/[^А-Яа-яA-Za-z0-9]/g, "").toUpperCase().substring(0, 10);
            organization = await storage.createOrganization({
              name: Организация,
              code: orgCode,
              active: true
            });
            results.organizations.created++;
          } else {
            results.organizations.existing++;
          }

          // Проверяем, существует ли пользователь с таким кодом в БД
          const existingUserByCode = await storage.getUserByEmployeeCode(ФизическоеЛицоКод);
          
          if (existingUserByCode) {
            (results.details as any[]).push({
              user: ФизическоеЛицоКод,
              status: "пропущен (уже существует в БД по employeeCode)"
            });
            results.duplicatesInDb++;
            continue;
          }

          // Создаем пользователя с username на основе кода сотрудника
          // Убираем все символы слева до первой цифры больше 0
          // Например: "ЗК-0003018" → "3018"
          const username = ФизическоеЛицоКод.replace(/^[^1-9]*/, '').trim();

          // employeeId равен username (очищенный номер)
          const employeeId = username;
          
          // Проверяем дубликат по employeeId
          const existingUserByEmployeeId = await storage.getUserByEmployeeId(employeeId);
          if (existingUserByEmployeeId) {
            (results.details as any[]).push({
              user: ФизическоеЛицоКод,
              status: `пропущен (employeeId "${employeeId}" уже существует у пользователя "${existingUserByEmployeeId.fullName}")`
            });
            results.duplicatesInDb++;
            continue;
          }
          
          // Проверяем дубликат по username
          const existingUserByUsername = await storage.getUserByUsername(username);
          if (existingUserByUsername) {
            (results.details as any[]).push({
              user: ФизическоеЛицоКод,
              status: `пропущен (username "${username}" уже существует у пользователя "${existingUserByUsername.fullName}")`
            });
            results.duplicatesInDb++;
            continue;
          }
          const qrCode = await generateEmployeeQRCode({
            fullName: ФИО,
            employeeId: employeeId,
            organization: Организация
          });

          await storage.createUser({
            username,
            password: "123456", // Пароль по умолчанию
            fullName: ФИО,
            organizationId: organization.id,
            employeeId: employeeId,
            employeeCode: ФизическоеЛицоКод,
            email: null,
            role: "user",
            qrCode: qrCode
          });

          results.success++;
          (results.details as any[]).push({
            user: ФизическоеЛицоКод,
            status: "создан"
          });

        } catch (error: any) {
          results.errors++;
          (results.details as any[]).push({
            user: userData.ФизическоеЛицоКод || "неизвестно",
            error: error.message
          });
        }
      }

      const totalDuplicates = results.duplicates + results.duplicatesInDb;
      const message = totalDuplicates > 0 
        ? `Загрузка завершена: ${results.success} успешно, ${results.errors} ошибок, ${totalDuplicates} дублей пропущено (${results.duplicates} в файле, ${results.duplicatesInDb} уже в БД)`
        : `Загрузка завершена: ${results.success} успешно, ${results.errors} ошибок`;
      
      res.json({
        message,
        results
      });

    } catch (error: any) {
      res.status(500).json({ message: "Ошибка при массовой загрузке", error: error.message });
    }
  });

  // Обновление пользователя
  app.put("/api/users/:id", async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      if (isNaN(userId)) {
        return res.status(400).json({ message: "Некорректный ID пользователя" });
      }

      // Получаем текущего пользователя
      const currentUser = await storage.getUser(userId);
      if (!currentUser) {
        return res.status(404).json({ message: "Пользователь не найден" });
      }

      // Проверяем только те поля, которые действительно обновляем
      const requestData = req.body;
      
      // Создаем объект только с разрешенными для обновления полями
      const updateData: any = {};
      if (requestData.password !== undefined) updateData.password = requestData.password;
      if (requestData.fullName !== undefined) updateData.fullName = requestData.fullName.trim();
      if (requestData.email !== undefined) updateData.email = requestData.email;
      if (requestData.organizationId !== undefined) updateData.organizationId = requestData.organizationId;
      
      // Если изменяется username, проверяем на уникальность
      if (requestData.username !== undefined && requestData.username !== currentUser.username) {
        const trimmedUsername = requestData.username.trim();
        const existingUser = await storage.getUserByUsername(trimmedUsername);
        if (existingUser && existingUser.id !== userId) {
          return res.status(400).json({ message: "Пользователь с таким логином уже существует" });
        }
        updateData.username = trimmedUsername;
      }
      
      // Если изменяется employeeId, проверяем на уникальность
      if (requestData.employeeId !== undefined && requestData.employeeId !== currentUser.employeeId) {
        const trimmedEmployeeId = requestData.employeeId.trim();
        const existingUser = await storage.getUserByEmployeeId(trimmedEmployeeId);
        if (existingUser && existingUser.id !== userId) {
          return res.status(400).json({ message: `Табельный номер "${trimmedEmployeeId}" уже используется пользователем "${existingUser.fullName}"` });
        }
        updateData.employeeId = trimmedEmployeeId;
      }
      
      // Если изменяется employeeCode, проверяем на уникальность
      if (requestData.employeeCode !== undefined && requestData.employeeCode !== currentUser.employeeCode) {
        const trimmedEmployeeCode = requestData.employeeCode.trim();
        const existingUser = await storage.getUserByEmployeeCode(trimmedEmployeeCode);
        if (existingUser && existingUser.id !== userId) {
          return res.status(400).json({ message: `Код сотрудника "${trimmedEmployeeCode}" уже используется пользователем "${existingUser.fullName}"` });
        }
        updateData.employeeCode = trimmedEmployeeCode;
      }
      
      // QR код постоянный - не обновляется при изменении данных сотрудника
      
      const user = await storage.updateUser(userId, updateData);
      res.json(user);
    } catch (error: any) {
      if (error.name === "ZodError") {
        return res.status(400).json({ message: fromZodError(error).message });
      }
      console.error("Update user error:", error);
      res.status(500).json({ message: "Ошибка обновления пользователя" });
    }
  });

  // Удаление пользователя
  app.delete("/api/users/:id", async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      const forceDelete = req.query.force === 'true';
      
      if (isNaN(userId)) {
        return res.status(400).json({ message: "Некорректный ID пользователя" });
      }

      // Проверяем, есть ли у пользователя заказы
      const userOrders = await storage.getUserOrders(userId);
      if (userOrders.length > 0 && !forceDelete) {
        return res.status(400).json({ 
          message: `У пользователя есть ${userOrders.length} заказов. Удаление невозможно.`,
          hasOrders: true,
          orderCount: userOrders.length
        });
      }

      if (forceDelete && userOrders.length > 0) {
        await storage.deleteUserWithOrders(userId);
      } else {
        await storage.deleteUser(userId);
      }
      
      res.json({ message: "Пользователь удален" });
    } catch (error) {
      console.error("Delete user error:", error);
      res.status(500).json({ message: "Ошибка удаления пользователя" });
    }
  });

  // Массовое удаление всех сотрудников
  app.delete("/api/users/bulk/employees", async (req, res) => {
    try {
      const deletedCount = await storage.deleteAllEmployees();
      res.json({ 
        message: `Удалено сотрудников: ${deletedCount}`,
        deletedCount 
      });
    } catch (error) {
      console.error("Bulk delete employees error:", error);
      res.status(500).json({ message: "Ошибка массового удаления сотрудников" });
    }
  });

  // Organizations
  app.get('/api/organizations', async (req, res) => {
    try {
      const organizations = await storage.getAllOrganizations();
      res.json(organizations);
    } catch (error) {
      console.error("Get organizations error:", error);
      res.status(500).json({ message: "Ошибка получения организаций" });
    }
  });

  app.get('/api/organizations/:id', async (req, res) => {
    try {
      const organizationId = parseInt(req.params.id);
      
      if (isNaN(organizationId)) {
        return res.status(400).json({ message: "Некорректный ID организации" });
      }

      const organization = await storage.getOrganizationById(organizationId);
      
      if (!organization) {
        return res.status(404).json({ message: "Организация не найдена" });
      }
      
      res.json(organization);
    } catch (error) {
      console.error("Get organization error:", error);
      res.status(500).json({ message: "Ошибка получения организации" });
    }
  });

  app.post('/api/organizations', async (req, res) => {
    try {
      const { name, code } = req.body;
      
      if (!name || !code) {
        return res.status(400).json({ message: "Название и код организации обязательны" });
      }

      const organization = await storage.createOrganization({
        name,
        code,
        active: true
      });
      
      res.status(201).json(organization);
    } catch (error) {
      console.error("Create organization error:", error);
      res.status(500).json({ message: "Ошибка создания организации" });
    }
  });

  app.put('/api/organizations/:id', async (req, res) => {
    try {
      const organizationId = parseInt(req.params.id);
      const { name, code } = req.body;
      
      if (isNaN(organizationId)) {
        return res.status(400).json({ message: "Некорректный ID организации" });
      }

      if (!name || !code) {
        return res.status(400).json({ message: "Название и код организации обязательны" });
      }

      const organization = await storage.updateOrganization(organizationId, {
        name,
        code
      });
      
      res.json(organization);
    } catch (error) {
      console.error("Update organization error:", error);
      res.status(500).json({ message: "Ошибка обновления организации" });
    }
  });

  app.delete('/api/organizations/:id', async (req, res) => {
    try {
      const organizationId = parseInt(req.params.id);
      
      if (isNaN(organizationId)) {
        return res.status(400).json({ message: "Некорректный ID организации" });
      }

      await storage.deleteOrganization(organizationId);
      res.json({ message: "Организация удалена" });
    } catch (error) {
      console.error("Delete organization error:", error);
      res.status(500).json({ message: "Ошибка удаления организации" });
    }
  });

  // Locations routes
  app.get('/api/locations', async (req, res) => {
    try {
      const locations = await storage.getAllLocations();
      res.json(locations);
    } catch (error) {
      console.error("Get locations error:", error);
      res.status(500).json({ message: "Ошибка получения местоположений" });
    }
  });

  app.post('/api/locations', async (req, res) => {
    try {
      const { name, address } = req.body;
      
      if (!name) {
        return res.status(400).json({ message: "Название местоположения обязательно" });
      }

      const location = await storage.createLocation({
        name,
        address: address || null,
        active: true
      });
      
      res.status(201).json(location);
    } catch (error) {
      console.error("Create location error:", error);
      res.status(500).json({ message: "Ошибка создания местоположения" });
    }
  });

  app.put('/api/locations/:id', async (req, res) => {
    try {
      const locationId = parseInt(req.params.id);
      const { name, address, active } = req.body;
      
      if (isNaN(locationId)) {
        return res.status(400).json({ message: "Некорректный ID местоположения" });
      }

      const location = await storage.updateLocation(locationId, {
        name,
        address,
        active
      });
      
      res.json(location);
    } catch (error) {
      console.error("Update location error:", error);
      res.status(500).json({ message: "Ошибка обновления местоположения" });
    }
  });

  app.delete('/api/locations/:id', async (req, res) => {
    try {
      const locationId = parseInt(req.params.id);
      
      if (isNaN(locationId)) {
        return res.status(400).json({ message: "Некорректный ID местоположения" });
      }

      await storage.deleteLocation(locationId);
      res.json({ message: "Местоположение удалено" });
    } catch (error) {
      console.error("Delete location error:", error);
      res.status(500).json({ message: "Ошибка удаления местоположения" });
    }
  });

  // Pickup Locations routes
  app.get('/api/pickup-locations', async (req, res) => {
    try {
      const locations = await storage.getAllPickupLocations();
      res.json(locations);
    } catch (error) {
      console.error("Get pickup locations error:", error);
      res.status(500).json({ message: "Ошибка получения мест выдачи" });
    }
  });

  app.post('/api/pickup-locations', async (req, res) => {
    try {
      const { name, locationId } = req.body;
      
      if (!name) {
        return res.status(400).json({ message: "Название обязательно" });
      }

      const newLocation = await storage.createPickupLocation({
        name,
        locationId: locationId || null,
        active: true
      });
      
      res.status(201).json(newLocation);
    } catch (error) {
      console.error("Create pickup location error:", error);
      res.status(500).json({ message: "Ошибка создания места выдачи" });
    }
  });

  app.put('/api/pickup-locations/:id', async (req, res) => {
    try {
      const pickupLocationId = parseInt(req.params.id);
      const { name, locationId, active } = req.body;
      
      if (isNaN(pickupLocationId)) {
        return res.status(400).json({ message: "Некорректный ID места выдачи" });
      }

      const updatedLocation = await storage.updatePickupLocation(pickupLocationId, { 
        name, 
        locationId: locationId !== undefined ? locationId : undefined,
        active 
      });
      res.json(updatedLocation);
    } catch (error) {
      console.error("Update pickup location error:", error);
      res.status(500).json({ message: "Ошибка обновления места выдачи" });
    }
  });

  app.delete('/api/pickup-locations/:id', async (req, res) => {
    try {
      const locationId = parseInt(req.params.id);
      
      if (isNaN(locationId)) {
        return res.status(400).json({ message: "Некорректный ID места выдачи" });
      }

      // Check if location is used by users
      const usersWithLocation = await db.execute(sql`
        SELECT COUNT(*) as count FROM users WHERE pickup_location_id = ${locationId}
      `);
      const userCount = Number(usersWithLocation.rows[0]?.count) || 0;
      
      if (userCount > 0) {
        return res.status(400).json({ 
          message: `Невозможно удалить место выдачи. К нему привязано пользователей: ${userCount}` 
        });
      }

      // Check if location is used by orders
      const ordersWithLocation = await db.execute(sql`
        SELECT COUNT(*) as count FROM orders WHERE pickup_location_id = ${locationId}
      `);
      const orderCount = Number(ordersWithLocation.rows[0]?.count) || 0;
      
      if (orderCount > 0) {
        return res.status(400).json({ 
          message: `Невозможно удалить место выдачи. К нему привязано заказов: ${orderCount}` 
        });
      }

      await storage.deletePickupLocation(locationId);
      res.json({ message: "Место выдачи удалено" });
    } catch (error) {
      console.error("Delete pickup location error:", error);
      res.status(500).json({ message: "Ошибка удаления места выдачи" });
    }
  });

  // Admin routes
  app.get('/api/admin/orders', async (req, res) => {
    try {
      const orders = await storage.getAllOrders();
      
      // Обогащаем заказы информацией о пользователях и организациях
      const enrichedOrders = await Promise.all(
        orders.map(async (order) => {
          const user = await storage.getUser(order.userId);
          const organization = user?.organizationId 
            ? await storage.getOrganizationById(user.organizationId)
            : null;
          
          return {
            ...order,
            user: user ? {
              fullName: user.fullName,
              employeeId: user.employeeId,
            } : null,
            organization: organization ? {
              name: organization.name,
              code: organization.code,
            } : null,
          };
        })
      );
      
      res.json(enrichedOrders);
    } catch (error) {
      console.error("Get admin orders error:", error);
      res.status(500).json({ message: "Ошибка получения заказов" });
    }
  });

  app.put('/api/admin/orders/:id/status', async (req, res) => {
    try {
      const orderId = parseInt(req.params.id);
      const { status } = req.body;
      
      if (isNaN(orderId)) {
        return res.status(400).json({ message: "Некорректный ID заказа" });
      }

      if (!status) {
        return res.status(400).json({ message: "Статус заказа обязателен" });
      }

      const validStatuses = ['confirmed', 'picked_up'];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ message: "Некорректный статус заказа. Доступны: Подтвержден, Выдан" });
      }

      const order = await storage.updateOrderStatus(orderId, status);
      res.json(order);
    } catch (error) {
      console.error("Update order status error:", error);
      res.status(500).json({ message: "Ошибка обновления статуса заказа" });
    }
  });

  // Формирование отчета
  app.post('/api/admin/reports/generate', async (req, res) => {
    try {
      let { startDate, endDate, organizationIds, locationIds, mealTypes, reportType } = req.body;

      if (!startDate || !endDate) {
        return res.status(400).json({ message: "Укажите период для отчета" });
      }

      // Получаем текущего пользователя для проверки ограничений supplier
      const userId = req.headers['x-user-id'];
      const userRole = req.headers['x-user-role'];
      
      if (!userId || (userRole !== 'admin' && userRole !== 'supplier')) {
        return res.status(403).json({ message: "Доступ запрещен" });
      }

      // Если это supplier, применяем его ограничения
      if (userRole === 'supplier') {
        const currentUser = await storage.getUser(parseInt(userId as string));
        if (!currentUser || currentUser.role !== 'supplier') {
          return res.status(403).json({ message: "Доступ запрещен" });
        }

        // Применяем ограничения supplier - ВСЕГДА используем их ограничения как основу
        // Если supplier задал фильтры, пересекаем их с ограничениями, иначе используем все разрешенные
        if (currentUser.allowedMealTypes && currentUser.allowedMealTypes.length > 0) {
          if (mealTypes && mealTypes.length > 0) {
            // Пересечение: только то, что разрешено И выбрано supplier
            mealTypes = mealTypes.filter((mt: string) => currentUser.allowedMealTypes!.includes(mt));
          } else {
            // Не выбрано ничего - используем все разрешенные
            mealTypes = currentUser.allowedMealTypes;
          }
        } else {
          // У supplier нет ограничений по типам - не фильтруем
          mealTypes = mealTypes || [];
        }

        if (currentUser.allowedOrganizationIds && currentUser.allowedOrganizationIds.length > 0) {
          if (organizationIds && organizationIds.length > 0) {
            // Пересечение: только то, что разрешено И выбрано supplier
            organizationIds = organizationIds.filter((id: number) => currentUser.allowedOrganizationIds!.includes(id));
          } else {
            // Не выбрано ничего - используем все разрешенные
            organizationIds = currentUser.allowedOrganizationIds;
          }
        } else {
          // У supplier нет ограничений по организациям - не фильтруем
          organizationIds = organizationIds || [];
        }

        if (currentUser.allowedPickupLocationIds && currentUser.allowedPickupLocationIds.length > 0) {
          if (locationIds && locationIds.length > 0) {
            // Пересечение: только то, что разрешено И выбрано supplier
            locationIds = locationIds.filter((id: number) => currentUser.allowedPickupLocationIds!.includes(id));
          } else {
            // Не выбрано ничего - используем все разрешенные
            locationIds = currentUser.allowedPickupLocationIds;
          }
        } else {
          // У supplier нет ограничений по местам выдачи - не фильтруем
          locationIds = locationIds || [];
        }
      }

      // Получаем все заказы
      const allOrders = await storage.getAllOrders();

      // Обогащаем заказы информацией о пользователях, организациях и местах выдачи
      const enrichedOrders = await Promise.all(
        allOrders.map(async (order) => {
          const user = await storage.getUser(order.userId);
          const organization = user?.organizationId 
            ? await storage.getOrganizationById(user.organizationId)
            : null;
          const pickupLocation = await storage.getPickupLocationById(order.pickupLocationId);
          
          return {
            ...order,
            user: user ? {
              id: user.id,
              fullName: user.fullName,
              employeeId: user.employeeId,
            } : null,
            organization: organization ? {
              id: organization.id,
              name: organization.name,
              code: organization.code,
            } : null,
            pickupLocationName: pickupLocation?.name || null,
          };
        })
      );

      // Фильтруем заказы по параметрам
      let filteredOrders = enrichedOrders.filter(order => {
        const orderDate = new Date(order.date);
        const start = new Date(startDate);
        const end = new Date(endDate);
        
        // Фильтр по дате
        if (orderDate < start || orderDate > end) {
          return false;
        }

        // Для отчета по выдаче - только выданные заказы
        if (reportType === 'issued_orders' && order.status !== 'picked_up') {
          return false;
        }

        // Фильтр по организациям
        if (organizationIds && organizationIds.length > 0) {
          if (!order.organization || !organizationIds.includes(order.organization.id)) {
            return false;
          }
        }

        // Фильтр по местам выдачи
        if (locationIds && locationIds.length > 0) {
          if (!locationIds.includes(order.pickupLocationId)) {
            return false;
          }
        }

        // Фильтр по типам заказов
        if (mealTypes && mealTypes.length > 0) {
          if (!mealTypes.includes(order.mealType)) {
            return false;
          }
        }

        return true;
      });

      // Формируем данные отчета
      const reportData = filteredOrders.map(order => ({
        id: order.id,
        organization: order.organization?.name || 'Не указано',
        organizationCode: order.organization?.code || '',
        location: order.pickupLocationName || 'Не указано',
        employeeId: order.user?.employeeId || '',
        employeeName: order.user?.fullName || '',
        mealType: order.mealType,
        date: order.date,
        status: order.status,
        totalAmount: order.totalAmount || '0',
        createdAt: order.createdAt,
        deliveryTime: order.deliveryTime,
      }));

      // Формируем метаданные отчета
      const reportMeta = {
        generatedAt: new Date().toISOString(),
        period: { startDate, endDate },
        totalRecords: reportData.length,
        filters: {
          organizations: organizationIds,
          locations: locationIds,
          mealTypes: mealTypes,
          reportType,
        },
      };

      res.json({
        meta: reportMeta,
        data: reportData,
      });
    } catch (error) {
      console.error("Generate report error:", error);
      res.status(500).json({ message: "Ошибка формирования отчета" });
    }
  });

  // Сводный отчет (группировка по организациям и точкам выдачи)
  app.post('/api/admin/reports/summary', async (req, res) => {
    try {
      let { startDate, endDate, organizationIds, locationIds, mealTypes } = req.body;

      if (!startDate || !endDate) {
        return res.status(400).json({ message: "Укажите период для отчета" });
      }

      // Получаем текущего пользователя для проверки ограничений supplier
      const userId = req.headers['x-user-id'];
      const userRole = req.headers['x-user-role'];
      
      if (!userId || (userRole !== 'admin' && userRole !== 'supplier')) {
        return res.status(403).json({ message: "Доступ запрещен" });
      }

      // Если это supplier, применяем его ограничения
      if (userRole === 'supplier') {
        const currentUser = await storage.getUser(parseInt(userId as string));
        if (!currentUser || currentUser.role !== 'supplier') {
          return res.status(403).json({ message: "Доступ запрещен" });
        }

        // Применяем ограничения supplier
        if (currentUser.allowedMealTypes && currentUser.allowedMealTypes.length > 0) {
          if (mealTypes && mealTypes.length > 0) {
            mealTypes = mealTypes.filter((mt: string) => currentUser.allowedMealTypes!.includes(mt));
          } else {
            mealTypes = currentUser.allowedMealTypes;
          }
        } else {
          mealTypes = mealTypes || [];
        }

        if (currentUser.allowedOrganizationIds && currentUser.allowedOrganizationIds.length > 0) {
          if (organizationIds && organizationIds.length > 0) {
            organizationIds = organizationIds.filter((id: number) => currentUser.allowedOrganizationIds!.includes(id));
          } else {
            organizationIds = currentUser.allowedOrganizationIds;
          }
        } else {
          organizationIds = organizationIds || [];
        }

        if (currentUser.allowedPickupLocationIds && currentUser.allowedPickupLocationIds.length > 0) {
          if (locationIds && locationIds.length > 0) {
            locationIds = locationIds.filter((id: number) => currentUser.allowedPickupLocationIds!.includes(id));
          } else {
            locationIds = currentUser.allowedPickupLocationIds;
          }
        } else {
          locationIds = locationIds || [];
        }
      }

      // Получаем все заказы
      const allOrders = await storage.getAllOrders();

      // Получаем все местоположения и точки выдачи
      const allLocations = await storage.getAllLocations();
      const allPickupLocations = await storage.getAllPickupLocations();

      // Обогащаем заказы информацией о пользователях, организациях и местах выдачи
      const enrichedOrders = await Promise.all(
        allOrders.map(async (order) => {
          const user = await storage.getUser(order.userId);
          const organization = user?.organizationId 
            ? await storage.getOrganizationById(user.organizationId)
            : null;
          const pickupLocation = await storage.getPickupLocationById(order.pickupLocationId);
          const location = pickupLocation?.locationId 
            ? allLocations.find(loc => loc.id === pickupLocation.locationId)
            : null;
          
          return {
            ...order,
            user: user ? {
              id: user.id,
              fullName: user.fullName,
              employeeId: user.employeeId,
            } : null,
            organization: organization ? {
              id: organization.id,
              name: organization.name,
              code: organization.code,
            } : null,
            pickupLocation: pickupLocation ? {
              id: pickupLocation.id,
              name: pickupLocation.name,
              locationId: pickupLocation.locationId,
            } : null,
            location: location ? {
              id: location.id,
              name: location.name,
              address: location.address,
            } : null,
          };
        })
      );

      // Фильтруем заказы по параметрам
      let filteredOrders = enrichedOrders.filter(order => {
        const orderDate = new Date(order.date);
        const start = new Date(startDate);
        const end = new Date(endDate);
        
        // Фильтр по дате
        if (orderDate < start || orderDate > end) {
          return false;
        }

        // Фильтр по организациям
        if (organizationIds && organizationIds.length > 0) {
          if (!order.organization || !organizationIds.includes(order.organization.id)) {
            return false;
          }
        }

        // Фильтр по местам выдачи
        if (locationIds && locationIds.length > 0) {
          if (!order.pickupLocation || !locationIds.includes(order.pickupLocation.id)) {
            return false;
          }
        }

        // Фильтр по типам заказов
        if (mealTypes && mealTypes.length > 0) {
          if (!mealTypes.includes(order.mealType)) {
            return false;
          }
        }

        return true;
      });

      // Группируем заказы по местоположениям и точкам выдачи
      const locationMap = new Map<number | string, {
        id: number | string;
        name: string;
        pickupLocations: Map<string, {
          name: string;
          total: number;
          lunchRussian: number;
          lunchTurkish: number;
          dinnerRussian: number;
          dinnerTurkish: number;
          breakfastRussian: number;
          breakfastTurkish: number;
          nightRussian: number;
          nightTurkish: number;
        }>;
      }>();

      // Подсчитываем заказы
      filteredOrders.forEach(order => {
        // Определяем местоположение
        const locationKey = order.location ? order.location.id : 'no-location';
        const locationName = order.location ? order.location.name : 'Без местоположения';

        // Инициализируем местоположение если его нет
        if (!locationMap.has(locationKey)) {
          locationMap.set(locationKey, {
            id: locationKey,
            name: locationName,
            pickupLocations: new Map(),
          });
        }

        const location = locationMap.get(locationKey)!;

        // Определяем точку выдачи
        const pickupKey = order.pickupLocation ? order.pickupLocation.name : 'Неизвестно';

        // Инициализируем точку выдачи если ее нет
        if (!location.pickupLocations.has(pickupKey)) {
          location.pickupLocations.set(pickupKey, {
            name: pickupKey,
            total: 0,
            lunchRussian: 0,
            lunchTurkish: 0,
            dinnerRussian: 0,
            dinnerTurkish: 0,
            breakfastRussian: 0,
            breakfastTurkish: 0,
            nightRussian: 0,
            nightTurkish: 0,
          });
        }

        const pickupLoc = location.pickupLocations.get(pickupKey)!;

        // Увеличиваем счетчики
        pickupLoc.total++;
        
        const isRussian = !order.menuLanguage || order.menuLanguage === 'russian';
        const isTurkish = order.menuLanguage === 'turkish';

        if (order.mealType === 'lunch') {
          if (isRussian) pickupLoc.lunchRussian++;
          if (isTurkish) pickupLoc.lunchTurkish++;
        } else if (order.mealType === 'dinner') {
          if (isRussian) pickupLoc.dinnerRussian++;
          if (isTurkish) pickupLoc.dinnerTurkish++;
        } else if (order.mealType === 'breakfast') {
          if (isRussian) pickupLoc.breakfastRussian++;
          if (isTurkish) pickupLoc.breakfastTurkish++;
        }
      });

      // Формируем итоговую структуру данных
      const locations = Array.from(locationMap.values()).map(loc => {
        const pickupLocations = Array.from(loc.pickupLocations.values());
        
        // Подсчитываем subtotal для местоположения
        const subtotal = pickupLocations.reduce((acc, pl) => ({
          total: acc.total + pl.total,
          lunchRussian: acc.lunchRussian + pl.lunchRussian,
          lunchTurkish: acc.lunchTurkish + pl.lunchTurkish,
          dinnerRussian: acc.dinnerRussian + pl.dinnerRussian,
          dinnerTurkish: acc.dinnerTurkish + pl.dinnerTurkish,
          breakfastRussian: acc.breakfastRussian + pl.breakfastRussian,
          breakfastTurkish: acc.breakfastTurkish + pl.breakfastTurkish,
          nightRussian: acc.nightRussian + pl.nightRussian,
          nightTurkish: acc.nightTurkish + pl.nightTurkish,
        }), { total: 0, lunchRussian: 0, lunchTurkish: 0, dinnerRussian: 0, dinnerTurkish: 0, breakfastRussian: 0, breakfastTurkish: 0, nightRussian: 0, nightTurkish: 0 });

        return {
          id: loc.id,
          name: loc.name,
          pickupLocations,
          subtotal,
        };
      });

      // Подсчитываем общий итог
      const grandTotal = locations.reduce((acc, loc) => ({
        total: acc.total + loc.subtotal.total,
        lunchRussian: acc.lunchRussian + loc.subtotal.lunchRussian,
        lunchTurkish: acc.lunchTurkish + loc.subtotal.lunchTurkish,
        dinnerRussian: acc.dinnerRussian + loc.subtotal.dinnerRussian,
        dinnerTurkish: acc.dinnerTurkish + loc.subtotal.dinnerTurkish,
        breakfastRussian: acc.breakfastRussian + loc.subtotal.breakfastRussian,
        breakfastTurkish: acc.breakfastTurkish + loc.subtotal.breakfastTurkish,
        nightRussian: acc.nightRussian + loc.subtotal.nightRussian,
        nightTurkish: acc.nightTurkish + loc.subtotal.nightTurkish,
      }), { total: 0, lunchRussian: 0, lunchTurkish: 0, dinnerRussian: 0, dinnerTurkish: 0, breakfastRussian: 0, breakfastTurkish: 0, nightRussian: 0, nightTurkish: 0 });

      res.json({
        meta: {
          generatedAt: new Date().toISOString(),
          period: { startDate, endDate },
          totalOrders: grandTotal.total,
          filters: {
            organizations: organizationIds,
            locations: locationIds,
            mealTypes: mealTypes,
          },
        },
        locations,
        grandTotal,
      });
    } catch (error) {
      console.error("Generate summary report error:", error);
      res.status(500).json({ message: "Ошибка формирования сводного отчета" });
    }
  });

  // Генерация QR кодов для существующих пользователей
  app.post("/api/admin/generate-qr-codes", async (req, res) => {
    try {
      console.log("Starting QR code generation...");
      const users = await storage.getAllUsers();
      const organizations = await storage.getAllOrganizations();
      
      console.log(`Found ${users.length} users and ${organizations.length} organizations`);
      
      let generated = 0;
      let skipped = 0;
      
      for (const user of users) {
        // Пропускаем пользователей, у которых уже есть QR код
        if (user.qrCode) {
          console.log(`User ${user.id} already has QR code, skipping...`);
          skipped++;
          continue;
        }
        
        // Пропускаем, если нет необходимых данных
        if (!user.fullName || !user.employeeId || !user.organizationId) {
          console.log(`User ${user.id} missing required data, skipping...`);
          skipped++;
          continue;
        }
        
        // Находим организацию
        const organization = organizations.find(org => org.id === user.organizationId);
        if (!organization) {
          console.log(`Organization ${user.organizationId} not found for user ${user.id}, skipping...`);
          skipped++;
          continue;
        }
        
        console.log(`Generating QR for user ${user.id}: ${user.fullName}, ${user.employeeId}, ${organization.name}`);
        
        // Генерируем QR код
        const qrCode = await generateEmployeeQRCode({
          fullName: user.fullName,
          employeeId: user.employeeId,
          organization: organization.name
        });
        
        console.log(`QR code generated, updating user ${user.id}...`);
        
        // Обновляем пользователя
        await storage.updateUser(user.id, { qrCode });
        generated++;
        console.log(`User ${user.id} updated successfully`);
      }
      
      console.log(`QR generation complete: ${generated} generated, ${skipped} skipped`);
      
      res.json({
        message: `Генерация завершена: создано ${generated}, пропущено ${skipped}`,
        generated,
        skipped,
        total: users.length
      });
    } catch (error: any) {
      console.error("Generate QR codes error:", error);
      res.status(500).json({ message: "Ошибка генерации QR кодов", error: error.message });
    }
  });

  // Массовая генерация QR кодов для печати (без сохранения в БД)
  app.post("/api/admin/users/batch-qr-codes", async (req, res) => {
    try {
      // 1. Валидация входных данных
      const batchQRSchema = z.object({
        userIds: z.array(z.number().int().positive()).min(1, "Требуется хотя бы один ID пользователя").max(300, "Максимум 300 пользователей за раз"),
        qrSize: z.number().int().min(100).max(600).optional().default(300)
      });

      const validatedData = batchQRSchema.parse(req.body);
      const { userIds, qrSize } = validatedData;

      // 2. Аутентификация: получаем пользователя по X-User-Id
      const userIdHeader = req.headers['x-user-id'];
      if (!userIdHeader) {
        console.warn("[BATCH_QR] Missing X-User-Id header");
        return res.status(401).json({ message: "Необходима аутентификация" });
      }

      const currentUserId = parseInt(userIdHeader as string, 10);
      if (isNaN(currentUserId)) {
        console.warn("[BATCH_QR] Invalid X-User-Id header");
        return res.status(401).json({ message: "Неверный формат ID пользователя" });
      }

      const currentUser = await storage.getUser(currentUserId);
      if (!currentUser) {
        console.warn(`[BATCH_QR] User ${currentUserId} not found`);
        return res.status(401).json({ message: "Пользователь не найден" });
      }

      // 3. Авторизация: проверка роли
      if (currentUser.role !== 'admin' && currentUser.role !== 'superadmin') {
        console.warn(`[BATCH_QR] User ${currentUserId} (role: ${currentUser.role}) attempted unauthorized access`);
        return res.status(403).json({ message: "Доступ запрещен. Требуется роль admin или superadmin" });
      }

      console.log(`[BATCH_QR] User ${currentUserId} (${currentUser.role}) requesting ${userIds.length} QR codes`);

      // 4. Admin и SuperAdmin имеют доступ ко всем пользователям
      console.log(`[BATCH_QR] ${currentUser.role} has full access to all users`);

      // 5. Генерация QR кодов
      const organizations = await storage.getAllOrganizations();
      const qrCodes = [];

      for (const userId of userIds) {

        const user = await storage.getUser(userId);
        
        if (!user || !user.fullName || !user.employeeId || !user.organizationId) {
          console.warn(`[BATCH_QR] Skipping user ${userId} - missing required data`);
          continue;
        }

        const organization = organizations.find(org => org.id === user.organizationId);
        if (!organization) {
          console.warn(`[BATCH_QR] Skipping user ${userId} - organization ${user.organizationId} not found`);
          continue;
        }

        const qrCode = await generateEmployeeQRCode({
          fullName: user.fullName,
          employeeId: user.employeeId,
          organization: organization.name
        }, qrSize);

        qrCodes.push({
          userId: user.id,
          fullName: user.fullName,
          employeeId: user.employeeId,
          organization: organization.name,
          qrCode
        });
      }

      console.log(`[BATCH_QR] Successfully generated ${qrCodes.length} QR codes for user ${currentUserId}`);
      res.json({ qrCodes });
    } catch (error: any) {
      if (error.name === 'ZodError') {
        console.error("[BATCH_QR] Validation error:", error.errors);
        return res.status(400).json({ 
          message: "Ошибка валидации данных", 
          errors: error.errors 
        });
      }
      console.error("[BATCH_QR] Unexpected error:", error);
      res.status(500).json({ message: "Ошибка генерации QR кодов", error: error.message });
    }
  });

  // SMTP Settings endpoints
  app.get("/api/superadmin/smtp-settings", async (req, res) => {
    try {
      const userRole = req.headers['x-user-role'];
      if (userRole !== 'superadmin') {
        return res.status(403).json({ message: "Access denied" });
      }

      const settings = await storage.getSmtpSettings();
      res.json(settings || null);
    } catch (error: any) {
      console.error("Get SMTP settings error:", error);
      res.status(500).json({ message: "Ошибка получения настроек SMTP" });
    }
  });

  app.post("/api/superadmin/smtp-settings", async (req, res) => {
    console.log('[SMTP SAVE] POST /api/superadmin/smtp-settings called');
    console.log('[SMTP SAVE] Request body:', JSON.stringify(req.body, null, 2));
    console.log('[SMTP SAVE] User role:', req.headers['x-user-role']);
    
    try {
      const userRole = req.headers['x-user-role'];
      if (userRole !== 'superadmin') {
        console.log('[SMTP SAVE] Access denied - not superadmin');
        return res.status(403).json({ message: "Access denied" });
      }

      console.log('[SMTP SAVE] Validating data...');
      const validatedData = insertSmtpSettingsSchema.parse(req.body);
      console.log('[SMTP SAVE] Data validated successfully');
      
      console.log('[SMTP SAVE] Checking for existing settings...');
      const existingSettings = await storage.getSmtpSettings();
      console.log('[SMTP SAVE] Existing settings:', existingSettings ? `ID: ${existingSettings.id}` : 'None');
      
      let settings;
      if (existingSettings) {
        console.log('[SMTP SAVE] Updating existing settings...');
        settings = await storage.updateSmtpSettings(existingSettings.id, validatedData);
        console.log('[SMTP SAVE] Settings updated successfully');
      } else {
        console.log('[SMTP SAVE] Creating new settings...');
        settings = await storage.createSmtpSettings(validatedData);
        console.log('[SMTP SAVE] Settings created successfully');
      }

      console.log('[SMTP SAVE] Returning settings to client');
      res.json(settings);
    } catch (error: any) {
      console.error("[SMTP SAVE] Error:", error);
      console.error("[SMTP SAVE] Error stack:", error.stack);
      if (error.name === "ZodError") {
        console.log('[SMTP SAVE] Validation error:', fromZodError(error).message);
        return res.status(400).json({ message: fromZodError(error).message });
      }
      res.status(500).json({ message: "Ошибка сохранения настроек SMTP" });
    }
  });

  app.post("/api/superadmin/test-smtp", async (req, res) => {
    const userId = req.headers['x-user-id'];
    const username = req.headers['x-username'];
    
    try {
      const userRole = req.headers['x-user-role'];
      if (userRole !== 'superadmin') {
        return res.status(403).json({ message: "Access denied" });
      }

      const { testEmail } = req.body;
      if (!testEmail || typeof testEmail !== 'string') {
        return res.status(400).json({ message: "Email адрес обязателен" });
      }

      const settings = await storage.getSmtpSettings();

      if (!settings || !settings.active) {
        return res.status(400).json({ message: "SMTP настройки не настроены или не активны" });
      }

      console.log(`[SMTP TEST] Attempting to send test email to ${testEmail}`);
      console.log(`[SMTP TEST] Using SMTP server: ${settings.host}:${settings.port}`);
      console.log(`[SMTP TEST] Secure connection: ${settings.secure}`);

      const nodemailer = await import("nodemailer");
      const transporter = nodemailer.default.createTransport({
        host: settings.host,
        port: settings.port,
        secure: settings.secure, // true для SSL (порт 465), false для STARTTLS (порт 587)
        auth: {
          user: settings.username,
          pass: settings.password,
        },
        requireTLS: true, // Требовать TLS для порта 587 (STARTTLS)
        tls: {
          rejectUnauthorized: false, // Разрешить самоподписанные сертификаты (для тестирования)
        },
        connectionTimeout: 10000,
        greetingTimeout: 5000,
      });

      // Проверяем подключение
      console.log('[SMTP TEST] Verifying SMTP connection...');
      await transporter.verify();
      console.log('[SMTP TEST] SMTP connection verified successfully');

      // Отправляем тестовое письмо
      console.log('[SMTP TEST] Sending test email...');
      await transporter.sendMail({
        from: `"${settings.fromName}" <${settings.fromEmail}>`,
        to: testEmail,
        subject: "Тест подключения SMTP",
        text: "Это тестовое сообщение для проверки настроек SMTP.",
        html: "<p>Это тестовое сообщение для проверки настроек SMTP.</p>",
      });

      console.log('[SMTP TEST] Test email sent successfully');
      
      // Логируем успешную отправку тестового письма
      await logAuditAction(req, {
        userId: userId ? parseInt(userId as string) : undefined,
        username: username as string,
        action: "test_smtp",
        entityType: "smtp_settings",
        entityId: settings.id,
        status: "success",
        details: {
          testEmail,
          smtpHost: settings.host,
          smtpPort: settings.port,
        },
      });
      
      res.json({ message: "Тестовое письмо отправлено успешно" });
    } catch (error: any) {
      console.error("Test SMTP error:", error);
      
      let errorMessage = "Ошибка отправки тестового письма";
      
      // Детальная обработка различных типов ошибок
      if (error.code === 'EDNS' || error.code === 'ENOTFOUND') {
        errorMessage = `Не удается найти SMTP сервер "${error.hostname}". Проверьте правильность адреса сервера или попробуйте другой SMTP сервер (например, smtp.gmail.com для Gmail).`;
      } else if (error.code === 'ETIMEDOUT' || error.code === 'ESOCKET') {
        errorMessage = `Превышено время ожидания подключения к SMTP серверу. Проверьте порт (обычно 587 для TLS, 465 для SSL) и настройки безопасности.`;
      } else if (error.code === 'EAUTH' || error.responseCode === 535) {
        errorMessage = `Ошибка аутентификации. Проверьте имя пользователя и пароль для SMTP сервера.`;
      } else if (error.code === 'ECONNECTION') {
        errorMessage = `Не удалось установить соединение с SMTP сервером. Проверьте настройки порта и безопасного соединения.`;
      } else if (error.message) {
        errorMessage = `Ошибка SMTP: ${error.message}`;
      }
      
      // Логируем неудачную попытку отправки
      await logAuditAction(req, {
        userId: userId ? parseInt(userId as string) : undefined,
        username: username as string,
        action: "test_smtp",
        entityType: "smtp_settings",
        status: "error",
        errorMessage: error.message || errorMessage,
        details: {
          testEmail: req.body.testEmail,
          errorCode: error.code,
          errorCommand: error.command,
        },
      });
      
      res.status(500).json({ 
        message: errorMessage,
        details: {
          code: error.code,
          command: error.command,
          response: error.response
        }
      });
    }
  });

  // Email Recipients endpoints
  app.get("/api/superadmin/email-recipients", async (req, res) => {
    try {
      const userRole = req.headers['x-user-role'];
      if (userRole !== 'superadmin') {
        return res.status(403).json({ message: "Access denied" });
      }

      const recipients = await storage.getAllEmailRecipients();
      res.json(recipients);
    } catch (error: any) {
      console.error("Get email recipients error:", error);
      res.status(500).json({ message: "Ошибка получения списка получателей" });
    }
  });

  app.post("/api/superadmin/email-recipients", async (req, res) => {
    try {
      const userRole = req.headers['x-user-role'];
      if (userRole !== 'superadmin') {
        return res.status(403).json({ message: "Access denied" });
      }

      const validatedData = insertEmailRecipientSchema.parse(req.body);
      const recipient = await storage.createEmailRecipient(validatedData);
      res.json(recipient);
    } catch (error: any) {
      console.error("Create email recipient error:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ message: fromZodError(error).message });
      }
      res.status(500).json({ message: "Ошибка создания получателя" });
    }
  });

  app.put("/api/superadmin/email-recipients/:id", async (req, res) => {
    try {
      const userRole = req.headers['x-user-role'];
      if (userRole !== 'superadmin') {
        return res.status(403).json({ message: "Access denied" });
      }

      const id = parseInt(req.params.id);
      const updateSchema = insertEmailRecipientSchema.partial();
      const validatedData = updateSchema.parse(req.body);
      const recipient = await storage.updateEmailRecipient(id, validatedData);
      res.json(recipient);
    } catch (error: any) {
      console.error("Update email recipient error:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ message: fromZodError(error).message });
      }
      res.status(500).json({ message: "Ошибка обновления получателя" });
    }
  });

  app.delete("/api/superadmin/email-recipients/:id", async (req, res) => {
    try {
      const userRole = req.headers['x-user-role'];
      if (userRole !== 'superadmin') {
        return res.status(403).json({ message: "Access denied" });
      }

      const id = parseInt(req.params.id);
      await storage.deleteEmailRecipient(id);
      res.json({ message: "Получатель удален" });
    } catch (error: any) {
      console.error("Delete email recipient error:", error);
      res.status(500).json({ message: "Ошибка удаления получателя" });
    }
  });

  app.get("/api/superadmin/audit-logs", async (req, res) => {
    try {
      const userRole = req.headers['x-user-role'];
      if (userRole !== 'superadmin') {
        return res.status(403).json({ message: "Access denied" });
      }

      const filters = {
        userId: req.query.userId ? parseInt(req.query.userId as string) : undefined,
        action: req.query.action as string | undefined,
        entityType: req.query.entityType as string | undefined,
        status: req.query.status as string | undefined,
        startDate: req.query.startDate as string | undefined,
        endDate: req.query.endDate as string | undefined,
        limit: req.query.limit ? parseInt(req.query.limit as string) : 100,
        offset: req.query.offset ? parseInt(req.query.offset as string) : 0,
      };

      const result = await storage.getAuditLogs(filters);
      res.json(result);
    } catch (error: any) {
      console.error("Get audit logs error:", error);
      res.status(500).json({ message: "Ошибка получения логов" });
    }
  });

  // Экспорт всей БД
  app.get("/api/superadmin/database/export", async (req, res) => {
    try {
      const userRole = req.headers['x-user-role'];
      if (userRole !== 'superadmin') {
        return res.status(403).json({ message: "Access denied" });
      }

      console.log("[DB EXPORT] Starting database export...");

      // Экспортируем все таблицы
      const [
        organizationsData,
        locationsData,
        pickupLocationsData,
        usersData,
        menuItemsData,
        ordersData,
        orderItemsData,
        smtpSettingsData,
        emailRecipientsData,
        auditLogsData
      ] = await Promise.all([
        db.select().from(organizations),
        db.select().from(locations),
        db.select().from(pickupLocations),
        db.select().from(users),
        db.select().from(menuItems),
        db.select().from(orders),
        db.select().from(orderItems),
        db.select().from(smtpSettings),
        db.select().from(emailRecipients),
        db.select().from(auditLogs)
      ]);

      const exportData = {
        version: "1.0",
        exportDate: new Date().toISOString(),
        tables: {
          organizations: organizationsData,
          locations: locationsData,
          pickupLocations: pickupLocationsData,
          users: usersData,
          menuItems: menuItemsData,
          orders: ordersData,
          orderItems: orderItemsData,
          smtpSettings: smtpSettingsData,
          emailRecipients: emailRecipientsData,
          auditLogs: auditLogsData
        }
      };

      console.log(`[DB EXPORT] Export completed: ${Object.keys(exportData.tables).map(k => `${k}=${(exportData.tables as any)[k].length}`).join(', ')}`);

      // Отправляем как JSON файл для скачивания
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="database_export_${new Date().toISOString().split('T')[0]}.json"`);
      res.json(exportData);

    } catch (error: any) {
      console.error("[DB EXPORT] Error:", error);
      res.status(500).json({ message: "Ошибка экспорта базы данных", error: error.message });
    }
  });

  // Импорт БД
  app.post("/api/superadmin/database/import", async (req, res) => {
    try {
      const userRole = req.headers['x-user-role'];
      if (userRole !== 'superadmin') {
        return res.status(403).json({ message: "Access denied" });
      }

      const importData = req.body;

      if (!importData.version || !importData.tables) {
        return res.status(400).json({ message: "Некорректный формат файла импорта" });
      }

      console.log("[DB IMPORT] Starting database import...");
      console.log(`[DB IMPORT] Import data: ${Object.keys(importData.tables).map(k => `${k}=${importData.tables[k].length}`).join(', ')}`);

      const results = {
        organizations: 0,
        locations: 0,
        pickupLocations: 0,
        users: 0,
        menuItems: 0,
        orders: 0,
        orderItems: 0,
        smtpSettings: 0,
        emailRecipients: 0,
        auditLogs: 0,
        errors: [] as string[]
      };

      // Импортируем в правильном порядке (сначала таблицы без зависимостей)
      
      // 1. Organizations
      if (importData.tables.organizations) {
        for (const org of importData.tables.organizations) {
          try {
            const existing = await storage.getOrganizationById(org.id);
            if (!existing) {
              await db.insert(organizations).values(org);
              results.organizations++;
            }
          } catch (error: any) {
            results.errors.push(`Organization ${org.id}: ${error.message}`);
          }
        }
      }

      // 2. Locations
      if (importData.tables.locations) {
        for (const loc of importData.tables.locations) {
          try {
            const existing = await storage.getLocationById(loc.id);
            if (!existing) {
              await db.insert(locations).values(loc);
              results.locations++;
            }
          } catch (error: any) {
            results.errors.push(`Location ${loc.id}: ${error.message}`);
          }
        }
      }

      // 3. Pickup Locations (зависит от locations)
      if (importData.tables.pickupLocations) {
        for (const pickupLoc of importData.tables.pickupLocations) {
          try {
            const existing = await storage.getPickupLocationById(pickupLoc.id);
            if (!existing) {
              await db.insert(pickupLocations).values(pickupLoc);
              results.pickupLocations++;
            }
          } catch (error: any) {
            results.errors.push(`PickupLocation ${pickupLoc.id}: ${error.message}`);
          }
        }
      }

      // 4. Users (зависит от organizations, pickupLocations)
      if (importData.tables.users) {
        for (const user of importData.tables.users) {
          try {
            const existing = await storage.getUser(user.id);
            if (!existing) {
              await db.insert(users).values(user);
              results.users++;
            }
          } catch (error: any) {
            results.errors.push(`User ${user.id}: ${error.message}`);
          }
        }
      }

      // 5. Menu Items
      if (importData.tables.menuItems) {
        for (const item of importData.tables.menuItems) {
          try {
            const [existing] = await db.select().from(menuItems).where(eq(menuItems.id, item.id));
            if (!existing) {
              await db.insert(menuItems).values(item);
              results.menuItems++;
            }
          } catch (error: any) {
            results.errors.push(`MenuItem ${item.id}: ${error.message}`);
          }
        }
      }

      // 6. Orders (зависит от users, pickupLocations)
      if (importData.tables.orders) {
        for (const order of importData.tables.orders) {
          try {
            const existing = await storage.getOrderById(order.id);
            if (!existing) {
              await db.insert(orders).values(order);
              results.orders++;
            }
          } catch (error: any) {
            results.errors.push(`Order ${order.id}: ${error.message}`);
          }
        }
      }

      // 7. Order Items (зависит от orders, menuItems)
      if (importData.tables.orderItems) {
        for (const item of importData.tables.orderItems) {
          try {
            const [existing] = await db.select().from(orderItems).where(eq(orderItems.id, item.id));
            if (!existing) {
              await db.insert(orderItems).values(item);
              results.orderItems++;
            }
          } catch (error: any) {
            results.errors.push(`OrderItem ${item.id}: ${error.message}`);
          }
        }
      }

      // 8. SMTP Settings
      if (importData.tables.smtpSettings) {
        for (const setting of importData.tables.smtpSettings) {
          try {
            const existing = await storage.getSmtpSettings();
            if (!existing) {
              await db.insert(smtpSettings).values(setting);
              results.smtpSettings++;
            }
          } catch (error: any) {
            results.errors.push(`SMTPSettings ${setting.id}: ${error.message}`);
          }
        }
      }

      // 9. Email Recipients
      if (importData.tables.emailRecipients) {
        for (const recipient of importData.tables.emailRecipients) {
          try {
            const existing = await storage.getEmailRecipientById(recipient.id);
            if (!existing) {
              await db.insert(emailRecipients).values(recipient);
              results.emailRecipients++;
            }
          } catch (error: any) {
            results.errors.push(`EmailRecipient ${recipient.id}: ${error.message}`);
          }
        }
      }

      // 10. Audit Logs
      if (importData.tables.auditLogs) {
        for (const log of importData.tables.auditLogs) {
          try {
            const [existing] = await db.select().from(auditLogs).where(eq(auditLogs.id, log.id));
            if (!existing) {
              await db.insert(auditLogs).values(log);
              results.auditLogs++;
            }
          } catch (error: any) {
            results.errors.push(`AuditLog ${log.id}: ${error.message}`);
          }
        }
      }

      console.log("[DB IMPORT] Import completed:", results);

      res.json({
        message: "Импорт завершен",
        results
      });

    } catch (error: any) {
      console.error("[DB IMPORT] Error:", error);
      res.status(500).json({ message: "Ошибка импорта базы данных", error: error.message });
    }
  });

  // Accountant Reports - Сводный отчет по организациям
  app.post('/api/accountant/reports/organization-summary', async (req, res) => {
    try {
      const { startDate, endDate, organizationIds } = req.body;

      if (!startDate || !endDate) {
        return res.status(400).json({ message: "Укажите период для отчета" });
      }

      const userId = req.headers['x-user-id'];
      const userRole = req.headers['x-user-role'];
      
      if (!userId || userRole !== 'accountant') {
        return res.status(403).json({ message: "Доступ запрещен" });
      }

      // Получаем данные бухгалтера
      const accountant = await storage.getUser(parseInt(userId as string));
      if (!accountant || accountant.role !== 'accountant') {
        return res.status(403).json({ message: "Доступ запрещен" });
      }

      // Применяем ограничения бухгалтера по организациям
      let allowedOrgIds: number[] = [];
      if (accountant.allowedOrganizationIds && accountant.allowedOrganizationIds.length > 0) {
        if (organizationIds && organizationIds.length > 0) {
          // Пересечение: только те организации, которые разрешены И выбраны
          allowedOrgIds = organizationIds.filter((id: number) => 
            accountant.allowedOrganizationIds!.includes(id)
          );
          // Если пересечение пустое - запрещаем доступ
          if (allowedOrgIds.length === 0) {
            return res.status(403).json({ message: "У вас нет доступа к выбранным организациям" });
          }
        } else {
          // Не выбрано ничего - используем все разрешенные
          allowedOrgIds = accountant.allowedOrganizationIds;
        }
      } else {
        // У бухгалтера нет ограничений - используем выбранные или все
        allowedOrgIds = organizationIds || [];
      }

      // Получаем все заказы
      const allOrders = await storage.getAllOrders();

      // Получаем организации
      const allOrganizations = await storage.getAllOrganizations();

      // Обогащаем заказы информацией о пользователях и организациях
      const enrichedOrders = await Promise.all(
        allOrders.map(async (order) => {
          const user = await storage.getUser(order.userId);
          const organization = user?.organizationId 
            ? allOrganizations.find(org => org.id === user.organizationId)
            : null;
          
          return {
            ...order,
            user: user ? {
              id: user.id,
              fullName: user.fullName,
              employeeId: user.employeeId,
              organizationId: user.organizationId
            } : null,
            organization: organization ? {
              id: organization.id,
              name: organization.name,
              code: organization.code
            } : null
          };
        })
      );

      // Фильтруем заказы по дате и организациям
      const filteredOrders = enrichedOrders.filter(order => {
        // Фильтр по дате
        if (order.date < startDate || order.date > endDate) {
          return false;
        }
        
        // Фильтр по организациям (если указаны)
        if (allowedOrgIds.length > 0) {
          if (!order.user?.organizationId || !allowedOrgIds.includes(order.user.organizationId)) {
            return false;
          }
        }

        return true;
      });

      // Группируем данные по организациям
      const organizationMap = new Map<number | string, {
        id: number | string;
        name: string;
        code: string;
        breakfastRussian: number;
        breakfastTurkish: number;
        lunchRussian: number;
        lunchTurkish: number;
        dinnerRussian: number;
        dinnerTurkish: number;
        nightRussian: number;
        nightTurkish: number;
        totalRussian: number;
        totalTurkish: number;
        total: number;
      }>();

      // Подсчитываем заказы по организациям
      filteredOrders.forEach(order => {
        const orgKey = order.organization ? order.organization.id : 'no-organization';
        const orgName = order.organization ? order.organization.name : 'Без организации';
        const orgCode = order.organization ? order.organization.code : 'N/A';

        // Инициализируем организацию если её нет
        if (!organizationMap.has(orgKey)) {
          organizationMap.set(orgKey, {
            id: orgKey,
            name: orgName,
            code: orgCode,
            breakfastRussian: 0,
            breakfastTurkish: 0,
            lunchRussian: 0,
            lunchTurkish: 0,
            dinnerRussian: 0,
            dinnerTurkish: 0,
            nightRussian: 0,
            nightTurkish: 0,
            totalRussian: 0,
            totalTurkish: 0,
            total: 0
          });
        }

        const org = organizationMap.get(orgKey)!;
        const isRussian = !order.menuLanguage || order.menuLanguage === 'russian';

        // Увеличиваем счетчики с учетом языка меню
        org.total++;
        if (order.mealType === 'breakfast') {
          if (isRussian) {
            org.breakfastRussian++;
            org.totalRussian++;
          } else {
            org.breakfastTurkish++;
            org.totalTurkish++;
          }
        } else if (order.mealType === 'lunch') {
          if (isRussian) {
            org.lunchRussian++;
            org.totalRussian++;
          } else {
            org.lunchTurkish++;
            org.totalTurkish++;
          }
        } else if (order.mealType === 'dinner') {
          if (isRussian) {
            org.dinnerRussian++;
            org.totalRussian++;
          } else {
            org.dinnerTurkish++;
            org.totalTurkish++;
          }
        } else if (order.mealType === 'night') {
          if (isRussian) {
            org.nightRussian++;
            org.totalRussian++;
          } else {
            org.nightTurkish++;
            org.totalTurkish++;
          }
        }
      });

      // Формируем итоговую структуру данных
      const organizations = Array.from(organizationMap.values()).sort((a, b) => {
        if (typeof a.name === 'string' && typeof b.name === 'string') {
          return a.name.localeCompare(b.name, 'ru');
        }
        return 0;
      });

      // Подсчитываем общий итог
      const grandTotal = organizations.reduce((acc, org) => ({
        total: acc.total + org.total,
        breakfastRussian: acc.breakfastRussian + org.breakfastRussian,
        breakfastTurkish: acc.breakfastTurkish + org.breakfastTurkish,
        lunchRussian: acc.lunchRussian + org.lunchRussian,
        lunchTurkish: acc.lunchTurkish + org.lunchTurkish,
        dinnerRussian: acc.dinnerRussian + org.dinnerRussian,
        dinnerTurkish: acc.dinnerTurkish + org.dinnerTurkish,
        nightRussian: acc.nightRussian + org.nightRussian,
        nightTurkish: acc.nightTurkish + org.nightTurkish,
        totalRussian: acc.totalRussian + org.totalRussian,
        totalTurkish: acc.totalTurkish + org.totalTurkish
      }), { 
        total: 0, 
        breakfastRussian: 0, 
        breakfastTurkish: 0, 
        lunchRussian: 0, 
        lunchTurkish: 0, 
        dinnerRussian: 0, 
        dinnerTurkish: 0, 
        nightRussian: 0, 
        nightTurkish: 0,
        totalRussian: 0,
        totalTurkish: 0
      });

      res.json({
        startDate,
        endDate,
        organizations,
        grandTotal,
        totalOrders: filteredOrders.length
      });

    } catch (error: any) {
      console.error("Error generating accountant report:", error);
      res.status(500).json({ message: "Ошибка формирования отчета", error: error.message });
    }
  });

  // FTP Sync Settings - Get settings
  app.get("/api/superadmin/ftp-settings", async (req, res) => {
    try {
      const userId = req.headers['x-user-id'];
      const userRole = req.headers['x-user-role'];
      
      if (!userId || userRole !== 'superadmin') {
        return res.status(403).json({ message: "Access denied" });
      }
      
      // Дополнительная проверка - пользователь с таким ID действительно существует и является superadmin
      const user = await storage.getUser(parseInt(userId as string));
      if (!user || user.role !== 'superadmin') {
        return res.status(403).json({ message: "Access denied" });
      }

      const settings = await db.query.ftpSyncSettings.findFirst({
        where: (ftpSyncSettings, { eq }) => eq(ftpSyncSettings.active, true),
      });

      res.json(settings || null);
    } catch (error: any) {
      console.error("Error fetching FTP settings:", error);
      res.status(500).json({ message: "Ошибка получения настроек FTP", error: error.message });
    }
  });

  // FTP Sync Settings - Create or Update settings
  app.post("/api/superadmin/ftp-settings", async (req, res) => {
    try {
      const userId = req.headers['x-user-id'];
      const userRole = req.headers['x-user-role'];
      
      if (!userId || userRole !== 'superadmin') {
        return res.status(403).json({ message: "Access denied" });
      }
      
      // Дополнительная проверка - пользователь с таким ID действительно существует и является superadmin
      const user = await storage.getUser(parseInt(userId as string));
      if (!user || user.role !== 'superadmin') {
        return res.status(403).json({ message: "Access denied" });
      }

      const settingsData = insertFtpSyncSettingsSchema.parse(req.body);

      // Деактивируем все существующие настройки
      await db
        .update(ftpSyncSettings)
        .set({ active: false })
        .where(eq(ftpSyncSettings.active, true));

      // Создаем новые настройки
      const [newSettings] = await db
        .insert(ftpSyncSettings)
        .values(settingsData)
        .returning();

      // Обновляем расписание FTP синхронизации
      await updateFtpSchedule();

      await logAuditAction(req, {
        userId: userId ? parseInt(userId as string) : undefined,
        action: "update_ftp_settings",
        entityType: "ftp_sync_settings",
        entityId: newSettings.id,
        details: { cronSchedule: newSettings.cronSchedule },
      });

      res.json(newSettings);
    } catch (error: any) {
      if (error.name === "ZodError") {
        return res.status(400).json({ message: fromZodError(error).message });
      }
      console.error("Error saving FTP settings:", error);
      res.status(500).json({ message: "Ошибка сохранения настроек FTP", error: error.message });
    }
  });

  // FTP Sync - Test connection
  app.post("/api/superadmin/ftp-test", async (req, res) => {
    try {
      const userId = req.headers['x-user-id'];
      const userRole = req.headers['x-user-role'];
      
      if (!userId || userRole !== 'superadmin') {
        return res.status(403).json({ message: "Access denied" });
      }
      
      // Дополнительная проверка - пользователь с таким ID действительно существует и является superadmin
      const user = await storage.getUser(parseInt(userId as string));
      if (!user || user.role !== 'superadmin') {
        return res.status(403).json({ message: "Access denied" });
      }

      const { host, port, username, password, path } = req.body;

      if (!host || !port || !username || !password || !path) {
        return res.status(400).json({ message: "Все поля обязательны для заполнения" });
      }

      const result = await testFtpConnection({ host, port, username, password, path });

      res.json(result);
    } catch (error: any) {
      console.error("Error testing FTP connection:", error);
      res.status(500).json({ 
        success: false,
        message: error.message || "Ошибка тестирования подключения FTP"
      });
    }
  });

  // FTP Sync - Trigger sync now
  app.post("/api/superadmin/ftp-sync-now", async (req, res) => {
    try {
      const userId = req.headers['x-user-id'];
      const userRole = req.headers['x-user-role'];
      
      if (!userId || userRole !== 'superadmin') {
        return res.status(403).json({ message: "Access denied" });
      }
      
      // Дополнительная проверка - пользователь с таким ID действительно существует и является superadmin
      const user = await storage.getUser(parseInt(userId as string));
      if (!user || user.role !== 'superadmin') {
        return res.status(403).json({ message: "Access denied" });
      }

      console.log("[FTP SYNC NOW] Manual sync triggered by user:", userId);

      // Запускаем синхронизацию
      const result = await performSync('manual', userId ? parseInt(userId as string) : undefined);

      await logAuditAction(req, {
        userId: userId ? parseInt(userId as string) : undefined,
        action: "manual_ftp_sync",
        entityType: "ftp_sync",
        details: {
          success: result.success,
          employeesAdded: result.employeesAdded,
          employeesUpdated: result.employeesUpdated,
          errors: result.errors.length,
        },
      });

      res.json(result);
    } catch (error: any) {
      console.error("Error triggering FTP sync:", error);
      res.status(500).json({ 
        success: false,
        message: error.message || "Ошибка запуска синхронизации"
      });
    }
  });

  // FTP Sync - Get sync logs
  app.get("/api/superadmin/sync-logs", async (req, res) => {
    try {
      const userId = req.headers['x-user-id'];
      const userRole = req.headers['x-user-role'];
      
      if (!userId || userRole !== 'superadmin') {
        return res.status(403).json({ message: "Access denied" });
      }
      
      // Дополнительная проверка - пользователь с таким ID действительно существует и является superadmin
      const user = await storage.getUser(parseInt(userId as string));
      if (!user || user.role !== 'superadmin') {
        return res.status(403).json({ message: "Access denied" });
      }

      const limit = parseInt(req.query.limit as string) || 50;
      const offset = parseInt(req.query.offset as string) || 0;

      const logs = await db
        .select()
        .from(syncLogs)
        .orderBy(sql`${syncLogs.createdAt} DESC`)
        .limit(limit)
        .offset(offset);

      const totalCount = await db
        .select({ count: sql<number>`count(*)` })
        .from(syncLogs);

      res.json({
        logs,
        total: totalCount[0]?.count || 0,
        limit,
        offset,
      });
    } catch (error: any) {
      console.error("Error fetching sync logs:", error);
      res.status(500).json({ message: "Ошибка получения истории синхронизаций", error: error.message });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
