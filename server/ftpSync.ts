import { Client } from "basic-ftp";
import { db } from "./db";
import { users, organizations, syncLogs, ftpSyncSettings } from "@shared/schema";
import { eq, and } from "drizzle-orm";
import nodemailer from "nodemailer";

interface EmployeeData {
  ТабельныйНомер: string;
  Организация: string;
  ФИО: string;
  ФизическоеЛицоКод: string;
}

interface SyncResult {
  success: boolean;
  filesProcessed: number;
  employeesAdded: number;
  employeesUpdated: number;
  organizationsCreated: number;
  errors: Array<{ message: string; details?: any }>;
}

export function normalizeEmployeeCode(code: string): string {
  const match = code.match(/\d+/);
  return match ? match[0] : code;
}

export async function connectToFtp(settings: {
  host: string;
  port: number;
  username: string;
  password: string;
}): Promise<Client> {
  const client = new Client();
  client.ftp.verbose = false;
  
  try {
    await client.access({
      host: settings.host,
      port: settings.port,
      user: settings.username,
      password: settings.password,
      secure: false,
    });
    
    return client;
  } catch (error) {
    throw new Error(`FTP connection failed: ${error instanceof Error ? error.message : String(error)}`);
  }
}

export async function downloadJsonFiles(client: Client, path: string): Promise<EmployeeData[]> {
  const allEmployees: EmployeeData[] = [];
  
  try {
    await client.cd(path);
    
    const fileList = await client.list();
    const jsonFiles = fileList.filter(file => 
      file.name.toLowerCase().endsWith('.json') && file.type === 0
    );
    
    if (jsonFiles.length === 0) {
      throw new Error(`No JSON files found in directory: ${path}`);
    }
    
    for (const file of jsonFiles) {
      try {
        const chunks: Buffer[] = [];
        
        await client.downloadTo({
          write: (chunk: Buffer) => {
            chunks.push(chunk);
          },
          close: () => {},
        } as any, file.name);
        
        const content = Buffer.concat(chunks).toString('utf-8');
        const data = JSON.parse(content);
        
        if (Array.isArray(data)) {
          allEmployees.push(...data);
        } else {
          throw new Error(`Invalid JSON format in file ${file.name}: expected array`);
        }
      } catch (error) {
        throw new Error(`Error processing file ${file.name}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
    
    return allEmployees;
  } catch (error) {
    throw new Error(`Failed to download JSON files: ${error instanceof Error ? error.message : String(error)}`);
  }
}

export async function syncEmployees(employees: EmployeeData[]): Promise<{
  added: number;
  updated: number;
  organizationsCreated: number;
  errors: Array<{ message: string; details?: any }>;
}> {
  let added = 0;
  let updated = 0;
  let organizationsCreated = 0;
  const errors: Array<{ message: string; details?: any }> = [];
  
  const orgCache = new Map<string, number>();
  
  for (const employee of employees) {
    try {
      if (!employee.ФизическоеЛицоКод || !employee.ТабельныйНомер || !employee.ФИО || !employee.Организация) {
        errors.push({
          message: 'Missing required fields',
          details: employee,
        });
        continue;
      }
      
      const normalizedCode = normalizeEmployeeCode(employee.ФизическоеЛицоКод);
      
      let organizationId = orgCache.get(employee.Организация);
      
      if (!organizationId) {
        const existingOrg = await db
          .select()
          .from(organizations)
          .where(eq(organizations.name, employee.Организация))
          .limit(1);
        
        if (existingOrg.length > 0) {
          organizationId = existingOrg[0].id;
          orgCache.set(employee.Организация, organizationId);
        } else {
          const orgCode = employee.Организация
            .split(' ')
            .map(word => word.substring(0, 3).toUpperCase())
            .join('');
          
          const [newOrg] = await db
            .insert(organizations)
            .values({
              name: employee.Организация,
              code: orgCode,
              active: true,
            })
            .returning();
          
          organizationId = newOrg.id;
          orgCache.set(employee.Организация, organizationId);
          organizationsCreated++;
        }
      }
      
      const existingUser = await db
        .select()
        .from(users)
        .where(eq(users.employeeCode, normalizedCode))
        .limit(1);
      
      if (existingUser.length > 0) {
        await db
          .update(users)
          .set({
            organizationId: organizationId,
          })
          .where(eq(users.employeeCode, normalizedCode));
        
        updated++;
      } else {
        await db.insert(users).values({
          username: normalizedCode,
          password: "123456",
          role: "user",
          organizationId: organizationId,
          employeeId: employee.ТабельныйНомер,
          employeeCode: normalizedCode,
          fullName: employee.ФИО,
          email: null,
          qrCode: normalizedCode,
        });
        
        added++;
      }
    } catch (error) {
      errors.push({
        message: `Error processing employee ${employee.ФИО}`,
        details: error instanceof Error ? error.message : String(error),
      });
    }
  }
  
  return { added, updated, organizationsCreated, errors };
}

export async function sendEmailNotification(
  email: string,
  result: SyncResult,
  startedAt: Date,
  completedAt: Date
): Promise<void> {
  try {
    const smtpSettings = await db.query.smtpSettings.findFirst({
      where: (smtpSettings, { eq }) => eq(smtpSettings.active, true),
    });
    
    if (!smtpSettings) {
      console.warn('No active SMTP settings found, skipping email notification');
      return;
    }
    
    const transporter = nodemailer.createTransport({
      host: smtpSettings.host,
      port: smtpSettings.port,
      secure: smtpSettings.secure,
      auth: {
        user: smtpSettings.username,
        pass: smtpSettings.password,
      },
    });
    
    const duration = Math.round((completedAt.getTime() - startedAt.getTime()) / 1000);
    
    const subject = result.success
      ? '✅ FTP Sync: Success'
      : '❌ FTP Sync: Failed';
    
    const html = `
      <h2>FTP Employee Synchronization Report</h2>
      <p><strong>Status:</strong> ${result.success ? 'Success' : 'Failed'}</p>
      <p><strong>Started:</strong> ${startedAt.toLocaleString()}</p>
      <p><strong>Completed:</strong> ${completedAt.toLocaleString()}</p>
      <p><strong>Duration:</strong> ${duration} seconds</p>
      
      <h3>Statistics</h3>
      <ul>
        <li>Files Processed: ${result.filesProcessed}</li>
        <li>Employees Added: ${result.employeesAdded}</li>
        <li>Employees Updated: ${result.employeesUpdated}</li>
        <li>Organizations Created: ${result.organizationsCreated}</li>
        <li>Errors: ${result.errors.length}</li>
      </ul>
      
      ${result.errors.length > 0 ? `
        <h3>Errors</h3>
        <ul>
          ${result.errors.map(err => `<li>${err.message}${err.details ? `: ${JSON.stringify(err.details)}` : ''}</li>`).join('')}
        </ul>
      ` : ''}
    `;
    
    await transporter.sendMail({
      from: `"${smtpSettings.fromName}" <${smtpSettings.fromEmail}>`,
      to: email,
      subject: subject,
      html: html,
    });
  } catch (error) {
    console.error('Failed to send email notification:', error);
  }
}

export async function performSync(
  triggeredBy: 'manual' | 'scheduled',
  triggeredByUserId?: number
): Promise<SyncResult> {
  const startedAt = new Date();
  let completedAt: Date;
  let client: Client | null = null;
  
  const result: SyncResult = {
    success: false,
    filesProcessed: 0,
    employeesAdded: 0,
    employeesUpdated: 0,
    organizationsCreated: 0,
    errors: [],
  };
  
  try {
    const settings = await db.query.ftpSyncSettings.findFirst({
      where: (ftpSyncSettings, { eq }) => eq(ftpSyncSettings.active, true),
    });
    
    if (!settings) {
      throw new Error('No active FTP sync settings found');
    }
    
    client = await connectToFtp({
      host: settings.host,
      port: settings.port,
      username: settings.username,
      password: settings.password,
    });
    
    const employees = await downloadJsonFiles(client, settings.path);
    result.filesProcessed = 1;
    
    const syncResult = await syncEmployees(employees);
    result.employeesAdded = syncResult.added;
    result.employeesUpdated = syncResult.updated;
    result.organizationsCreated = syncResult.organizationsCreated;
    result.errors = syncResult.errors;
    
    result.success = syncResult.errors.length === 0;
    completedAt = new Date();
    
    await db.insert(syncLogs).values({
      status: result.success ? 'success' : (result.errors.length < employees.length ? 'partial' : 'error'),
      startedAt: startedAt,
      completedAt: completedAt,
      filesProcessed: result.filesProcessed,
      employeesAdded: result.employeesAdded,
      employeesUpdated: result.employeesUpdated,
      organizationsCreated: result.organizationsCreated,
      errors: result.errors.length > 0 ? result.errors : null,
      triggeredBy: triggeredBy,
      triggeredByUserId: triggeredByUserId || null,
    });
    
    if (settings.notificationEmail) {
      await sendEmailNotification(settings.notificationEmail, result, startedAt, completedAt);
    }
  } catch (error) {
    result.success = false;
    result.errors.push({
      message: 'Sync failed',
      details: error instanceof Error ? error.message : String(error),
    });
    
    completedAt = new Date();
    
    await db.insert(syncLogs).values({
      status: 'error',
      startedAt: startedAt,
      completedAt: completedAt,
      filesProcessed: result.filesProcessed,
      employeesAdded: result.employeesAdded,
      employeesUpdated: result.employeesUpdated,
      organizationsCreated: result.organizationsCreated,
      errors: result.errors,
      triggeredBy: triggeredBy,
      triggeredByUserId: triggeredByUserId || null,
    });
  } finally {
    if (client) {
      client.close();
    }
  }
  
  return result;
}

export async function testFtpConnection(settings: {
  host: string;
  port: number;
  username: string;
  password: string;
  path: string;
}): Promise<{ success: boolean; message: string }> {
  let client: Client | null = null;
  
  try {
    client = await connectToFtp(settings);
    
    await client.cd(settings.path);
    const fileList = await client.list();
    
    const jsonFiles = fileList.filter(file => 
      file.name.toLowerCase().endsWith('.json') && file.type === 1
    );
    
    return {
      success: true,
      message: `Connection successful. Found ${jsonFiles.length} JSON file(s) in directory.`,
    };
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : String(error),
    };
  } finally {
    if (client) {
      client.close();
    }
  }
}
