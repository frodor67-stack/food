import cron from "node-cron";
import nodemailer from "nodemailer";
import { storage } from "./storage";
import { db } from "./db";
import { orders, users, organizations, pickupLocations } from "@shared/schema";
import { eq, and, gte, lte, desc } from "drizzle-orm";
import XLSX from "xlsx";

interface ReportData {
  id: number;
  organization: string;
  organizationCode: string;
  location: string;
  employeeId: string;
  employeeName: string;
  mealType: string;
  date: string;
  status: string;
  totalAmount: string;
  createdAt: Date | null;
  deliveryTime: Date | null;
}

async function generateDailyReport(): Promise<ReportData[]> {
  const today = new Date();
  const dateStr = today.toISOString().split('T')[0];

  return await generateReportForDateRange(dateStr, dateStr);
}

async function generateWeeklyReport(): Promise<ReportData[]> {
  const today = new Date();
  const weekAgo = new Date(today);
  weekAgo.setDate(today.getDate() - 7);

  const startDate = weekAgo.toISOString().split('T')[0];
  const endDate = today.toISOString().split('T')[0];

  return await generateReportForDateRange(startDate, endDate);
}

async function generateMonthlyReport(): Promise<ReportData[]> {
  const today = new Date();
  const monthAgo = new Date(today);
  monthAgo.setDate(today.getDate() - 30);

  const startDate = monthAgo.toISOString().split('T')[0];
  const endDate = today.toISOString().split('T')[0];

  return await generateReportForDateRange(startDate, endDate);
}

async function generateReportForDateRange(startDate: string, endDate: string): Promise<ReportData[]> {
  const allOrders = await db
    .select({
      order: orders,
      user: users,
      organization: organizations,
      pickupLocation: pickupLocations,
    })
    .from(orders)
    .leftJoin(users, eq(orders.userId, users.id))
    .leftJoin(organizations, eq(users.organizationId, organizations.id))
    .leftJoin(pickupLocations, eq(orders.pickupLocationId, pickupLocations.id))
    .where(
      and(
        gte(orders.date, startDate),
        lte(orders.date, endDate)
      )
    )
    .orderBy(desc(orders.createdAt));

  return allOrders.map(({ order, user, organization, pickupLocation }) => ({
    id: order.id,
    organization: organization?.name || 'Не указано',
    organizationCode: organization?.code || '',
    location: pickupLocation?.name || 'Не указано',
    employeeId: user?.employeeId || '',
    employeeName: user?.fullName || '',
    mealType: order.mealType,
    date: order.date,
    status: order.status,
    totalAmount: order.totalAmount || '0',
    createdAt: order.createdAt,
    deliveryTime: order.deliveryTime,
  }));
}

function generateExcelBuffer(data: ReportData[], reportType: string): Buffer {
  const mealTypeLabels: Record<string, string> = {
    breakfast: 'Завтрак',
    lunch: 'Обед',
    dinner: 'Ужин',
    night: 'Ночная смена',
  };

  const statusLabels: Record<string, string> = {
    confirmed: 'Подтвержден',
    picked_up: 'Выдан',
  };

  const worksheetData = data.map((row) => ({
    'ID': row.id,
    'Организация': row.organization,
    'Код организации': row.organizationCode,
    'Место выдачи': row.location,
    'ID сотрудника': row.employeeId,
    'Имя сотрудника': row.employeeName,
    'Тип питания': mealTypeLabels[row.mealType] || row.mealType,
    'Дата': row.date,
    'Статус': statusLabels[row.status] || row.status,
    'Сумма': row.totalAmount,
    'Создан': row.createdAt ? new Date(row.createdAt).toLocaleString('ru-RU') : '',
    'Выдан': row.deliveryTime ? new Date(row.deliveryTime).toLocaleString('ru-RU') : '',
  }));

  const worksheet = XLSX.utils.json_to_sheet(worksheetData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, reportType);

  return XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
}

async function sendEmailReport(recipient: any, reportType: string, reportData: ReportData[]) {
  const smtpSettings = await storage.getSmtpSettings();

  if (!smtpSettings || !smtpSettings.active) {
    console.log(`[EMAIL SCHEDULER] SMTP settings not configured or inactive, skipping email to ${recipient.email}`);
    return;
  }

  const transporter = nodemailer.createTransport({
    host: smtpSettings.host,
    port: smtpSettings.port,
    secure: smtpSettings.secure, // true для SSL (порт 465), false для STARTTLS (порт 587)
    auth: {
      user: smtpSettings.username,
      pass: smtpSettings.password,
    },
    requireTLS: true, // Требовать TLS для порта 587 (STARTTLS)
    tls: {
      rejectUnauthorized: false, // Разрешить самоподписанные сертификаты
    },
  });

  const reportTypeLabels: Record<string, string> = {
    daily: 'Ежедневный',
    weekly: 'Еженедельный',
    monthly: 'Ежемесячный',
  };

  const reportLabel = reportTypeLabels[reportType] || reportType;
  const today = new Date().toLocaleDateString('ru-RU');

  const excelBuffer = generateExcelBuffer(reportData, reportLabel);

  try {
    await transporter.sendMail({
      from: `"${smtpSettings.fromName}" <${smtpSettings.fromEmail}>`,
      to: recipient.email,
      subject: `${reportLabel} отчет по заказам - ${today}`,
      html: `
        <html>
          <head>
            <style>
              body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
              .header { background-color: #4CAF50; color: white; padding: 20px; text-align: center; }
              .content { padding: 20px; }
              .footer { background-color: #f1f1f1; padding: 10px; text-align: center; font-size: 12px; color: #666; }
              .stats { background-color: #f9f9f9; padding: 15px; margin: 15px 0; border-left: 4px solid #4CAF50; }
              .stats p { margin: 5px 0; }
            </style>
          </head>
          <body>
            <div class="header">
              <h1>${reportLabel} отчет</h1>
              <p>FoodOrder System</p>
            </div>
            <div class="content">
              <p>Здравствуйте, ${recipient.name}!</p>
              <p>Автоматически сгенерированный ${reportLabel.toLowerCase()} отчет по заказам на питание.</p>
              <div class="stats">
                <h3>Статистика:</h3>
                <p><strong>Дата отчета:</strong> ${today}</p>
                <p><strong>Всего заказов:</strong> ${reportData.length}</p>
                <p><strong>Подтвержденных:</strong> ${reportData.filter(r => r.status === 'confirmed').length}</p>
                <p><strong>Выданных:</strong> ${reportData.filter(r => r.status === 'picked_up').length}</p>
              </div>
              <p>Детальный отчет прикреплен к письму в формате Excel.</p>
            </div>
            <div class="footer">
              <p>Это автоматическое сообщение. Пожалуйста, не отвечайте на него.</p>
              <p>FoodOrder System © ${new Date().getFullYear()}</p>
            </div>
          </body>
        </html>
      `,
      attachments: [
        {
          filename: `${reportLabel}_отчет_${today.replace(/\./g, '-')}.xlsx`,
          content: excelBuffer,
        },
      ],
    });

    console.log(`[EMAIL SCHEDULER] Report sent successfully to ${recipient.email} (${reportLabel})`);
  } catch (error: any) {
    console.error(`[EMAIL SCHEDULER] Failed to send email to ${recipient.email}:`, error.message);
  }
}

async function checkAndSendReports() {
  const now = new Date();
  const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  console.log(`[EMAIL SCHEDULER] Checking scheduled reports at ${currentTime}...`);

  const systemSettings = await storage.getSystemSettings();
  if (systemSettings.maintenanceMode) {
    console.log(`[EMAIL SCHEDULER] Maintenance mode is active, skipping scheduled reports at ${currentTime}`);
    return;
  }

  const recipients = await storage.getAllEmailRecipients();
  const activeRecipients = recipients.filter(r => r.active && r.scheduleTime === currentTime);

  if (activeRecipients.length === 0) {
    console.log(`[EMAIL SCHEDULER] No recipients scheduled for ${currentTime}`);
    return;
  }

  console.log(`[EMAIL SCHEDULER] Found ${activeRecipients.length} recipients for ${currentTime}`);

  for (const recipient of activeRecipients) {
    for (const reportType of recipient.reportTypes || []) {
      try {
        let reportData: ReportData[];

        switch (reportType) {
          case 'daily':
            reportData = await generateDailyReport();
            break;
          case 'weekly':
            reportData = await generateWeeklyReport();
            break;
          case 'monthly':
            reportData = await generateMonthlyReport();
            break;
          default:
            console.log(`[EMAIL SCHEDULER] Unknown report type: ${reportType}`);
            continue;
        }

        console.log(`[EMAIL SCHEDULER] Generated ${reportType} report for ${recipient.email}: ${reportData.length} records`);
        await sendEmailReport(recipient, reportType, reportData);
      } catch (error: any) {
        console.error(`[EMAIL SCHEDULER] Error processing ${reportType} report for ${recipient.email}:`, error.message);
      }
    }
  }
}

export function startEmailScheduler() {
  console.log('[EMAIL SCHEDULER] Starting email report scheduler...');

  cron.schedule('* * * * *', async () => {
    try {
      await checkAndSendReports();
    } catch (error: any) {
      console.error('[EMAIL SCHEDULER] Error in scheduled task:', error.message);
    }
  });

  console.log('[EMAIL SCHEDULER] Email scheduler started successfully (runs every minute)');
}
