import prisma from '@/lib/db';

export type ActivityAction =
  | 'SHOP_CREATED'
  | 'SHOP_UPDATED'
  | 'SHOP_DISABLED'
  | 'SHOP_ENABLED'
  | 'SUBSCRIPTION_RENEWED'
  | 'REMINDERS_DISPATCHED';

export async function logActivity(params: {
  actorId?: string | null;
  actorEmail?: string | null;
  action: ActivityAction;
  entity?: string;
  entityId?: string | null;
  details?: string;
}): Promise<void> {
  try {
    await prisma.activityLog.create({
      data: {
        actorId: params.actorId ?? null,
        actorEmail: params.actorEmail ?? null,
        action: params.action,
        entity: params.entity ?? 'shop',
        entityId: params.entityId ?? null,
        details: params.details ?? null,
      },
    });
  } catch (err) {
    console.warn('Activity log write failed (non-fatal):', err);
  }
}
