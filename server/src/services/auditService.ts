import type { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';

export async function logAdminAction(params: {
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: Prisma.InputJsonValue;
  ipAddress?: string | null;
}) {
  return prisma.auditLog.create({
    data: {
      actorId: params.actorId ?? null,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId ?? null,
      details: params.details,
      ipAddress: params.ipAddress?.slice(0, 64) ?? null,
    },
  });
}
