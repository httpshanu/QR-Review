import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { adminGuard } from '@/lib/auth/admin-guard';
import { computeDaysRemaining } from '@/lib/plans';
import { getShopAccess } from '@/lib/subscription';
import { isRazorpayConfigured } from '@/lib/razorpay';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const denied = await adminGuard(req);
  if (denied) return denied;

  try {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [
      shops,
      totalReviews,
      totalScans,
      totalRedirects,
      paidOrders,
      activityLogs,
      reminderLogs,
      recentScans,
      recentReviews,
    ] = await Promise.all([
      prisma.shop.findMany({
        include: {
          subscriptions: {
            orderBy: { createdAt: 'desc' },
            take: 1,
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.review.count(),
      prisma.scanEvent.count({ where: { eventType: 'scan' } }),
      prisma.scanEvent.count({ where: { eventType: 'google_redirect' } }),
      prisma.paymentOrder.findMany({
        where: { status: 'paid' },
        select: { amount: true, createdAt: true },
      }),
      prisma.activityLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
      prisma.reminderLog.findMany({
        orderBy: { sentAt: 'desc' },
        take: 25,
        include: { shop: { select: { name: true, slug: true } } },
      }),
      prisma.scanEvent.findMany({
        where: {
          eventType: 'scan',
          createdAt: { gte: new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000) },
        },
        select: { createdAt: true },
      }),
      prisma.review.findMany({
        where: {
          createdAt: { gte: new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000) },
        },
        select: { createdAt: true },
      }),
    ]);

    let activeShops = 0;
    let expiringSoonShops = 0;
    let expiredShops = 0;
    let disabledShops = 0;

    const expiringList: Array<{
      id: string;
      slug: string;
      name: string;
      businessType: string;
      city: string;
      daysRemaining: number;
      endAt: string | null;
    }> = [];

    for (const s of shops) {
      const access = getShopAccess(s, now);
      const sub = s.subscriptions[0];
      const days = sub ? computeDaysRemaining(sub.endAt, now) : 0;

      if (access === 'DISABLED') {
        disabledShops += 1;
      } else if (access === 'EXPIRED') {
        expiredShops += 1;
      } else {
        activeShops += 1;
        if (days <= 7) {
          expiringSoonShops += 1;
          expiringList.push({
            id: s.id,
            slug: s.slug,
            name: s.name,
            businessType: s.businessType,
            city: s.city,
            daysRemaining: days,
            endAt: sub ? sub.endAt.toISOString() : null,
          });
        }
      }
    }

    expiringList.sort((a, b) => a.daysRemaining - b.daysRemaining);

    const totalRevenue = paidOrders.reduce((sum, o) => sum + o.amount, 0);
    const monthlyRevenue = paidOrders
      .filter((o) => o.createdAt >= monthStart)
      .reduce((sum, o) => sum + o.amount, 0);

    // Build last 4 calendar months trend series from real DB events
    const trends: Array<{ label: string; scans: number; reviews: number }> = [];
    for (let i = 3; i >= 0; i -= 1) {
      const mStart = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const mEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
      const label = mStart.toLocaleDateString('en-IN', { month: 'short' });
      const scans = recentScans.filter(
        (e) => e.createdAt >= mStart && e.createdAt < mEnd
      ).length;
      const reviews = recentReviews.filter(
        (r) => r.createdAt >= mStart && r.createdAt < mEnd
      ).length;
      trends.push({ label, scans, reviews });
    }

    return NextResponse.json({
      success: true,
      kpis: {
        totalShops: shops.length,
        activeShops,
        expiringSoonShops,
        expiredShops,
        disabledShops,
        totalReviews,
        totalScans,
        totalRedirects,
        monthlyRevenue,
        totalRevenue,
      },
      trends,
      expiringSoon: expiringList.slice(0, 5),
      activityLogs: activityLogs.map((a) => ({
        ...a,
        createdAt: a.createdAt.toISOString(),
      })),
      reminderLogs: reminderLogs.map((r) => ({
        id: r.id,
        shopId: r.shopId,
        shopName: r.shop.name,
        shopSlug: r.shop.slug,
        reminderType: r.reminderType,
        recipient: r.recipient,
        channel: r.channel,
        status: r.status,
        sentAt: r.sentAt.toISOString(),
      })),
      integrations: {
        gemini: Boolean(process.env.GEMINI_API_KEY),
        anthropic: Boolean(process.env.ANTHROPIC_API_KEY),
        openai: Boolean(process.env.OPENAI_API_KEY),
        googlePlaces: Boolean(process.env.GOOGLE_PLACES_API_KEY),
        razorpay: isRazorpayConfigured(),
        resend: Boolean(process.env.RESEND_API_KEY),
        otpWebhook: Boolean(process.env.OTP_WEBHOOK_URL),
      },
    });
  } catch (error) {
    console.error('Admin overview failed:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to load admin overview' },
      { status: 500 }
    );
  }
}
