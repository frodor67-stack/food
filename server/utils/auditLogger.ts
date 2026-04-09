import { storage } from "../storage";
import type { InsertAuditLog } from "@shared/schema";
import type { Request } from "express";

export interface AuditLogParams {
  userId?: number;
  username?: string;
  action: string;
  entityType?: string;
  entityId?: number;
  details?: Record<string, any>;
  status?: "success" | "error";
  errorMessage?: string;
}

export async function logAuditAction(
  req: Request,
  params: AuditLogParams
): Promise<void> {
  try {
    const ipAddress = req.ip || req.connection.remoteAddress || "unknown";
    const userAgent = req.headers["user-agent"] || "unknown";

    const logData: InsertAuditLog = {
      userId: params.userId || null,
      username: params.username || null,
      action: params.action,
      entityType: params.entityType || null,
      entityId: params.entityId || null,
      details: params.details ? JSON.parse(JSON.stringify(params.details)) : null,
      ipAddress,
      userAgent,
      status: params.status || "success",
      errorMessage: params.errorMessage || null,
    };

    await storage.createAuditLog(logData);
  } catch (error) {
    console.error("[AUDIT-LOGGER] Failed to create audit log:", error);
  }
}
