import { Client } from "basic-ftp";
import { db } from "./db";
import { users, organizations, syncLogs, ftpSyncSettings } from "@shared/schema";
import { eq, inArray, or, sql } from "drizzle-orm";
import nodemailer from "nodemailer";
import { Writable } from "stream";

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
  // Extract the last sequence of digits from the string
  const match = code.match(/(\d+)$/);
  if (match) {
    // Remove leading zeros from the extracted number
    return match[1].replace(/^0+/, '');
  }
  // Fallback: return the original code if no digits found (or handle as needed)
  return code.replace(/^0+/, '');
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

export async function downloadJsonFiles(client: Client, path: string): Promise<{
  employees: EmployeeData[];
  fileNames: string[];
}> {
  const allEmployees: EmployeeData[] = [];
  const fileNames: string[] = [];

  try {
    await client.cd(path);

    const fileList = await client.list();
    console.log(`[FTP] Found ${fileList.length} files in ${path}:`, fileList.map(f => `${f.name} (type: ${f.type})`));

    const jsonFiles = fileList.filter(file =>
      file.name.toLowerCase().endsWith('.json')
    );

    if (jsonFiles.length === 0) {
      console.log(`[FTP] No new JSON files found in ${path}.`);
      return { employees: [], fileNames: [] };
    }

    for (const file of jsonFiles) {
      try {
        const chunks: Buffer[] = [];
        const writable = new Writable({
          write(chunk, encoding, callback) {
            chunks.push(chunk);
            callback();
          }
        });

        await client.downloadTo(writable, file.name);

        const content = Buffer.concat(chunks).toString('utf-8');
        const data = JSON.parse(content);

        if (Array.isArray(data)) {
          allEmployees.push(...data);
          fileNames.push(file.name);
        } else {
          throw new Error(`Invalid JSON format in file ${file.name}: expected array`);
        }
      } catch (error) {
        throw new Error(`Error processing file ${file.name}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }

    return { employees: allEmployees, fileNames };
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

  for (const employee of employees) {
    if (!employee.ФизическоеЛицоКод) {
      errors.push({
        message: 'Missing required field ФизическоеЛицоКод',
        details: employee,
      });
      continue;
    }

    const rawCode = employee.ФизическоеЛицоКод.trim();
    const normalizedCode = normalizeEmployeeCode(rawCode);
    const fullName = (employee.ФИО ? employee.ФИО.trim() : null) || `Employee ${normalizedCode}`;
    const orgName = employee.Организация ? employee.Организация.trim() : null;

    // Find organization
    let orgId: number | null = null;
    if (orgName) {
      const [org] = await db
        .select()
        .from(organizations)
        .where(eq(organizations.name, orgName))
        .limit(1);

      if (org) {
        orgId = org.id;
      } else {
        // Create organization if not exists
        const [newOrg] = await db
          .insert(organizations)
          .values({
            name: orgName,
            code: `ORG-${Math.random().toString(36).substring(7).toUpperCase()}`, // Temporary code
            active: true
          })
          .returning();
        orgId = newOrg.id;
        organizationsCreated++;
      }
    }

    // Match user by raw code OR normalized code (to handle legacy data)
    const existingUsers = await db
      .select()
      .from(users)
      .where(
        or(
          eq(users.employeeId, rawCode),
          eq(users.employeeId, normalizedCode), // Check if ID was stored as normalized
          eq(users.username, normalizedCode),
          eq(users.employeeCode, normalizedCode),
          eq(users.employeeCode, rawCode), // Check if Code was stored as raw
          // Add trimming logic to find existing users with "dirty" data (trailing spaces)
          sql`TRIM(${users.employeeId}) = ${rawCode}`,
          sql`TRIM(${users.employeeId}) = ${normalizedCode}`,
          sql`TRIM(${users.username}) = ${normalizedCode}`,
          sql`TRIM(${users.employeeCode}) = ${normalizedCode}`,
          sql`TRIM(${users.employeeCode}) = ${rawCode}`
        )
      );
    // Removed .limit(1) to find all potential candidates to handle duplicates smarter

    // Logic to handle multiple matches:
    // 1. If an EXACT match exists (clean username), use it. This prevents unique constraint errors.
    // 2. If no exact match, but a DIRTY match exists (spaces), use it and clean it.
    // 3. If multiple dirty matches, pick one (e.g., first id).

    let existingUser = null;
    if (existingUsers.length > 0) {
      // Find exact match first
      existingUser = existingUsers.find(u => u.username === normalizedCode);

      // If no exact match, try to find one that becomes equal when trimmed
      if (!existingUser) {
        existingUser = existingUsers.find(u => u.username.trim() === normalizedCode);
      }

      // Fallback to the first one found if logic above fails (shouldn't happen with the query)
      if (!existingUser) {
        existingUser = existingUsers[0];
      }
    }

    if (existingUser) {
      // Update existing user
      await db
        .update(users)
        .set({
          organizationId: orgId,
          employeeId: rawCode, // Update to raw code if it was different
          employeeCode: normalizedCode,
          fullName: fullName,
          username: normalizedCode, // Enforce normalized code as username (login)
          // Don't update password for existing users to preserve access
        })
        .where(eq(users.id, existingUser.id));
      updated++;
    } else {
      // Create new user
      try {
        const { hashPassword } = await import("./services/password.service");
        const defaultPasswordHash = await hashPassword("123456");

        await db.insert(users).values({
          username: normalizedCode,
          password: defaultPasswordHash, // Default password
          role: "user",
          organizationId: orgId,
          employeeId: rawCode, // Store raw code in employeeId (renamed concept to КодФизЛица)
          employeeCode: normalizedCode, // Store normalized code in employeeCode
          fullName: employee.ФИО,
          email: null,
          qrCode: normalizedCode,
        });

        added++;
      } catch (error) {
        errors.push({
          message: `Error processing employee ${employee.ФИО}`,
          details: error instanceof Error ? error.message : String(error),
        });
      }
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

    const { employees, fileNames } = await downloadJsonFiles(client, settings.path);
    result.filesProcessed = fileNames.length;

    const syncResult = await syncEmployees(employees);
    result.employeesAdded = syncResult.added;
    result.employeesUpdated = syncResult.updated;
    result.organizationsCreated = syncResult.organizationsCreated;
    result.errors = syncResult.errors;

    result.success = syncResult.errors.length === 0;

    // Use a more permissive condition for archiving:
    // If we have files and syncEmployees at least attempted to run, we archive.
    // We only skip archiving if the whole sync failed with an exception before this point.
    if (fileNames.length > 0) {
      try {
        const archiveDir = "archive";
        //console.log(`[FTP] Archiving ${fileNames.length} files to ${archiveDir}...`);

        await client.ensureDir(archiveDir);
        await client.cd(settings.path);

        for (const fileName of fileNames) {
          const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
          const newName = `${fileName.replace('.json', '')}_${timestamp}.json`;
          const targetPath = `${archiveDir}/${newName}`;

          console.log(`[FTP] Moving ${fileName} -> ${targetPath}`);
          await client.rename(fileName, targetPath);
        }
        console.log(`[FTP] Archiving completed successfully`);
      } catch (archiveError) {
        console.error('[FTP] Failed to archive files:', archiveError);
        result.errors.push({
          message: 'Sync attempted but archiving failed',
          details: archiveError instanceof Error ? archiveError.message : String(archiveError),
        });
      }
    }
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
