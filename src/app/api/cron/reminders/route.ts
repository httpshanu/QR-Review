import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { logActivity } from '@/lib/activity';
import { getSessionFromRequest, SessionPayload } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

async function authorizeCronOrAdmin(req: Request): Promise<{
  denied: NextResponse | null;
  session: SessionPayload | null;
}> {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get('authorization');

  if (cronSecret && authHeader === `Bearer ${cronSecret}`) {
    return { denied: null, session: null };
  }

  const session = await getSessionFromRequest(req);
  if (session?.role === 'admin') {
    return { denied: null, session };
  }

  return {
    denied: NextResponse.json(
      { success: false, error: 'Unauthorized: valid CRON_SECRET or admin session required' },
      { status: 401 }
    ),
    session: null,
  };
}

export async function GET(req: Request) {
  const { denied, session } = await authorizeCronOrAdmin(req);
  if (denied) return denied;

  const { searchParams } = new URL(req.url);
  const preview = searchParams.get('preview') === '1';
  return handleReminders({ preview, session });
}

export async function POST(req: Request) {
  const { denied, session } = await authorizeCronOrAdmin(req);
  if (denied) return denied;

  let body: { shopId?: string; force?: boolean } = {};
  try {
    body = await req.json();
  } catch {
    // empty body allowed for automated cron calls
  }
  return handleReminders({
    preview: false,
    session,
    targetShopId: body.shopId,
    force: Boolean(body.force),
  });
}

async function sendResendEmail(to: string, subject: string, text: string): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return false;

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || 'alerts@reviewbooster.local',
        to: [to],
        subject,
        text,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function handleReminders(options: {
  preview: boolean;
  session: SessionPayload | null;
  targetShopId?: string;
  force?: boolean;
}) {
  try {
    const now = new Date();

    // 1. Mark past-due active subscriptions as expired in real time
    if (!options.preview) {
      await prisma.subscription.updateMany({
        where: {
          status: 'active',
          endAt: { lt: now },
        },
        data: {
          status: 'expired',
          daysRemaining: 0,
        },
      });
    }

    const shops = await prisma.shop.findMany({
      where: {
        status: 'active',
        ...(options.targetShopId ? { id: options.targetShopId } : {}),
      },
      include: {
        subscriptions: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const adminAlertEmail = process.env.ADMIN_ALERT_EMAIL;

    const notifications: Array<{
      shopId: string;
      shopName: string;
      ownerPhone: string;
      ownerEmail: string | null;
      reminderType: string;
      daysRemaining: number;
      expiryDate: string;
      message: string;
      whatsAppUrl: string;
      emailSent: boolean;
      alreadyNotified: boolean;
      status: 'sent' | 'pending' | 'skipped';
    }> = [];

    let dispatchedCount = 0;

    for (const shop of shops) {
      const sub = shop.subscriptions[0];
      if (!sub) continue;

      const diffTime = sub.endAt.getTime() - now.getTime();
      const days = Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));

      if (days > 7) continue;

      const reminderType =
        diffTime <= 0 ? 'expired' : days <= 1 ? '1_day' : days <= 3 ? '3_days' : '7_days';

      const formattedDate = sub.endAt.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });

      const renewUrl = `${appUrl}/owner`;
      const message =
        diffTime <= 0
          ? `URGENT NOTICE for ${shop.name}: Your QR Review Booster subscription has EXPIRED on ${formattedDate}. Your counter QR scanner is currently paused. Renew now: ${renewUrl}`
          : `Subscription Expiry Reminder for ${shop.name}: Your QR Review Booster plan expires in ${days} day(s) on ${formattedDate}. Renew today to keep your QR active: ${renewUrl}`;

      const cleanPhone = shop.ownerPhone.replace(/\D/g, '');
      const whatsAppUrl = `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(
        message
      )}`;

      const existingOwnerLog = await prisma.reminderLog.findFirst({
        where: {
          shopId: shop.id,
          subscriptionId: sub.id,
          reminderType,
          recipient: 'owner',
        },
      });

      const alreadyNotified = Boolean(existingOwnerLog);

      if (options.preview) {
        notifications.push({
          shopId: shop.id,
          shopName: shop.name,
          ownerPhone: shop.ownerPhone,
          ownerEmail: shop.ownerEmail,
          reminderType,
          daysRemaining: days,
          expiryDate: formattedDate,
          message,
          whatsAppUrl,
          emailSent: false,
          alreadyNotified,
          status: alreadyNotified ? 'sent' : 'pending',
        });
        continue;
      }

      // Skip duplicate unless admin explicitly requested force resend
      if (alreadyNotified && !options.force) {
        notifications.push({
          shopId: shop.id,
          shopName: shop.name,
          ownerPhone: shop.ownerPhone,
          ownerEmail: shop.ownerEmail,
          reminderType,
          daysRemaining: days,
          expiryDate: formattedDate,
          message,
          whatsAppUrl,
          emailSent: false,
          alreadyNotified: true,
          status: 'skipped',
        });
        continue;
      }

      let ownerEmailSent = false;
      if (shop.ownerEmail) {
        ownerEmailSent = await sendResendEmail(
          shop.ownerEmail,
          `QR Review Booster: Plan ${diffTime <= 0 ? 'Expired' : `Expiring in ${days}d`} - ${shop.name}`,
          message
        );
      }

      await prisma.reminderLog.create({
        data: {
          shopId: shop.id,
          subscriptionId: sub.id,
          reminderType,
          recipient: 'owner',
          channel: ownerEmailSent ? 'email' : 'whatsapp',
          message,
          status: 'sent',
        },
      });

      // Notify Super Admin once per (subscriptionId, reminderType)
      if (adminAlertEmail) {
        const existingAdminLog = await prisma.reminderLog.findFirst({
          where: {
            shopId: shop.id,
            subscriptionId: sub.id,
            reminderType,
            recipient: 'admin',
          },
        });
        if (!existingAdminLog || options.force) {
          const adminMsg = `[Admin Alert] Shop "${shop.name}" (${shop.ownerPhone}) is ${
            diffTime <= 0 ? 'EXPIRED' : `expiring in ${days} day(s)`
          } on ${formattedDate}. Slug: /r/${shop.slug}`;
          const adminEmailSent = await sendResendEmail(
            adminAlertEmail,
            `[Admin] ${shop.name} - ${reminderType.replace('_', ' ').toUpperCase()}`,
            adminMsg
          );
          await prisma.reminderLog.create({
            data: {
              shopId: shop.id,
              subscriptionId: sub.id,
              reminderType,
              recipient: 'admin',
              channel: adminEmailSent ? 'email' : 'whatsapp',
              message: adminMsg,
              status: adminEmailSent ? 'sent' : 'pending',
            },
          });
        }
      }

      dispatchedCount += 1;
      notifications.push({
        shopId: shop.id,
        shopName: shop.name,
        ownerPhone: shop.ownerPhone,
        ownerEmail: shop.ownerEmail,
        reminderType,
        daysRemaining: days,
        expiryDate: formattedDate,
        message,
        whatsAppUrl,
        emailSent: ownerEmailSent,
        alreadyNotified,
        status: 'sent',
      });
    }

    if (!options.preview && dispatchedCount > 0) {
      await logActivity({
        actorId: options.session?.userId ?? null,
        actorEmail: options.session?.email ?? 'cron-scheduler',
        action: 'REMINDERS_DISPATCHED',
        entity: 'reminder',
        details: `Dispatched ${dispatchedCount} expiry alert(s)`,
      });
    }

    const recentLogs = await prisma.reminderLog.findMany({
      orderBy: { sentAt: 'desc' },
      take: 15,
      include: { shop: { select: { name: true } } },
    });

    return NextResponse.json({
      success: true,
      preview: options.preview,
      timestamp: now.toISOString(),
      totalExpiring: notifications.length,
      dispatchedCount,
      notifications,
      recentLogs: recentLogs.map((l) => ({
        id: l.id,
        shopName: l.shop.name,
        reminderType: l.reminderType,
        recipient: l.recipient,
        channel: l.channel,
        status: l.status,
        sentAt: l.sentAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error('Failed to process expiry reminders:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to process reminders' },
      { status: 500 }
    );
  }
}
