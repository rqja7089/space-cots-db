import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";

export async function writeAuditLog(input: {
  userId?: string | null;
  entityType: string;
  entityId?: string | null;
  action: string;
  before?: unknown;
  after?: unknown;
  ipAddress?: string | null;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        userId: input.userId ?? null,
        entityType: input.entityType,
        entityId: input.entityId ?? null,
        action: input.action,
        before:
          input.before === undefined
            ? undefined
            : (input.before as Prisma.InputJsonValue),
        after:
          input.after === undefined
            ? undefined
            : (input.after as Prisma.InputJsonValue),
        ipAddress: input.ipAddress ?? null,
      },
    });
  } catch (error) {
    console.error("Failed to write audit log", error);
  }
}
