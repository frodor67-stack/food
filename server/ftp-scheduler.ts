import cron, { type ScheduledTask } from "node-cron";
import { db } from "./db";
import { ftpSyncSettings } from "@shared/schema";
import { eq } from "drizzle-orm";
import { performSync } from "./ftpSync";

let currentTask: ScheduledTask | null = null;
let currentSchedule: string | null = null;

async function checkAndRunSync() {
  console.log('[FTP SCHEDULER] Checking for scheduled FTP sync...');

  try {
    const { storage } = await import("./storage");
    const systemSettings = await storage.getSystemSettings();
    if (systemSettings.maintenanceMode) {
      console.log('[FTP SCHEDULER] Maintenance mode is active, skipping scheduled FTP sync');
      return;
    }

    const settings = await db.query.ftpSyncSettings.findFirst({
      where: (ftpSyncSettings, { eq }) => eq(ftpSyncSettings.active, true),
    });

    if (!settings) {
      console.log('[FTP SCHEDULER] No active FTP sync settings found');
      return;
    }

    console.log('[FTP SCHEDULER] Starting scheduled FTP sync...');
    const result = await performSync('scheduled');

    if (result.success) {
      console.log(`[FTP SCHEDULER] Sync completed successfully. Added: ${result.employeesAdded}, Updated: ${result.employeesUpdated}`);
    } else {
      console.error(`[FTP SCHEDULER] Sync failed with ${result.errors.length} errors`);
    }
  } catch (error) {
    console.error('[FTP SCHEDULER] Error in scheduled sync:', error instanceof Error ? error.message : String(error));
  }
}

export async function updateFtpSchedule() {
  try {
    const settings = await db.query.ftpSyncSettings.findFirst({
      where: (ftpSyncSettings, { eq }) => eq(ftpSyncSettings.active, true),
    });

    const newSchedule = settings?.cronSchedule || null;

    if (newSchedule === currentSchedule && currentTask) {
      return;
    }

    if (currentTask) {
      currentTask.stop();
      currentTask = null;
      console.log('[FTP SCHEDULER] Stopped previous FTP sync schedule');
    }

    if (settings && newSchedule && cron.validate(newSchedule)) {
      currentTask = cron.schedule(newSchedule, async () => {
        await checkAndRunSync();
      });

      currentSchedule = newSchedule;
      console.log(`[FTP SCHEDULER] FTP sync scheduled with cron pattern: ${newSchedule}`);
    } else if (settings && newSchedule) {
      console.error(`[FTP SCHEDULER] Invalid cron schedule: ${newSchedule}`);
    } else {
      currentSchedule = null;
      console.log('[FTP SCHEDULER] No active FTP sync settings, schedule disabled');
    }
  } catch (error) {
    console.error('[FTP SCHEDULER] Error updating FTP schedule:', error instanceof Error ? error.message : String(error));
  }
}

export async function startFtpScheduler() {
  console.log('[FTP SCHEDULER] Starting FTP sync scheduler...');

  await updateFtpSchedule();

  cron.schedule('*/5 * * * *', async () => {
    await updateFtpSchedule();
  });

  console.log('[FTP SCHEDULER] FTP scheduler started successfully (checks for schedule changes every 5 minutes)');
}
