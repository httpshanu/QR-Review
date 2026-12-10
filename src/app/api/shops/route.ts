import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/db';
import { adminGuard, requireAuth } from '@/lib/auth/admin-guard';
import { logActivity } from '@/lib/activity';
import { normalizeIndianPhone } from '@/lib/phone';
import { computeDaysRemaining, getPlanPrice, TRIAL_DAYS } from '@/lib/plans';
import {
  computeSubscriptionPeriod,
  createPermanentSlug,
  endOfDayIST,
  getShopAccess,
  validateGoogleReviewLink,
} from '@/lib/subscription';
import { SUPPORTED_LANGUAGES } from '@/types';

const createShopSchema = z.object({
  name: z.string().min(2).max(120),
  businessType: z.string().min(2).max(40).default('restaurant'),
  city: z.string().min(2).max(80).default('Mumbai'),
  ownerName: z.string().max(80).optional(),
  ownerPhone: z.string().min(10),
  ownerEmail: z.string().email().optional().or(z.literal('')),
  googleReviewLink: z.string().optional().or(z.literal('')),
  defaultLanguage: z.enum(SUPPORTED_LANGUAGES).default('english'),
  planMonths: z.number().int().default(6),
  placeId: z.string().max(120).optional(),
  googleRating: z.number().min(1).max(5).optional(),
  googleReviewCount: z.number().int().min(0).optional(),
});

export async function GET(request: Request) {
  const auth = await requireAuth(request);
  if (auth.error) return auth.error;
  const session = auth.session;

  try {
    const whereClause =
      session.role === 'admin'
        ? undefined
        : {
            OR: [
              { ownerId: session.userId },
              ...(session.phone ? [{ ownerPhone: session.phone }] : []),
            ],
          };

    const shops = await prisma.shop.findMany({
      where: whereClause,
      include: {
        subscriptions: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
        _count: {
          select: { reviews: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const scanCounts = await prisma.scanEvent.groupBy({
      by: ['shopId'],
      where: {
        eventType: 'scan',
        shopId: { in: shops.map((s) => s.id) },
      },
      _count: { _all: true },
    });
    const scanMap = new Map(scanCounts.map((r) => [r.shopId, r._count._all]));

    const now = new Date();
    const formatted = shops.map((s) => {
      const sub = s.subscriptions[0];
      const access = getShopAccess(s, now);
      return {
        id: s.id,
        slug: s.slug,
        name: s.name,
        businessType: s.businessType,
        city: s.city,
        ownerId: s.ownerId,
        ownerName: s.ownerName,
        ownerPhone: s.ownerPhone,
        ownerEmail: s.ownerEmail,
        googleReviewLink: s.googleReviewLink,
        defaultLanguage: s.defaultLanguage,
        placeId: s.placeId,
        googleRating: s.googleRating,
        googleReviewCount: s.googleReviewCount,
        logoUrl: s.logoUrl,
        bannerUrl: s.bannerUrl,
        status: s.status,
        isExpired: access !== 'ACTIVE',
        createdAt: s.createdAt.toISOString(),
        updatedAt: s.updatedAt.toISOString(),
        totalReviews: s._count.reviews,
        totalScans: scanMap.get(s.id) ?? 0,
        subscription: sub
          ? {
              id: sub.id,
              shopId: sub.shopId,
              planMonths: sub.planMonths,
              isTrial: sub.isTrial,
              startAt: sub.startAt.toISOString(),
              endAt: sub.endAt.toISOString(),
              amount: sub.amount,
              status: access === 'EXPIRED' ? 'expired' : sub.status,
              daysRemaining: computeDaysRemaining(sub.endAt, now),
              createdAt: sub.createdAt.toISOString(),
            }
          : undefined,
      };
    });

    return NextResponse.json({ success: true, shops: formatted });
  } catch (error) {
    console.error('Failed to fetch shops from DB:', error);
    return NextResponse.json(
      { success: false, error: 'Database query failed' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireAuth(request, ['admin']);
  if (auth.error) return auth.error;

  try {
    const raw = await request.json();
    const parsed = createShopSchema.safeParse({
      ...raw,
      planMonths: raw?.planMonths !== undefined ? Number(raw.planMonths) : 6,
      googleRating:
        raw?.googleRating !== undefined && raw.googleRating !== ''
          ? Number(raw.googleRating)
          : undefined,
      googleReviewCount:
        raw?.googleReviewCount !== undefined && raw.googleReviewCount !== ''
          ? Number(raw.googleReviewCount)
          : undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Invalid shop data' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const normalizedPhone = normalizeIndianPhone(data.ownerPhone);
    if (!normalizedPhone) {
      return NextResponse.json(
        { success: false, error: 'Valid 10-digit Indian mobile number required' },
        { status: 400 }
      );
    }

    const linkValidation = validateGoogleReviewLink(data.googleReviewLink || '');
    if (!linkValidation.valid) {
      return NextResponse.json(
        { success: false, error: linkValidation.error || 'Invalid Google review URL' },
        { status: 400 }
      );
    }

    const isTrial = data.planMonths === 0;
    const amount = isTrial ? 0 : getPlanPrice(data.planMonths);
    if (!isTrial && !amount) {
      return NextResponse.json(
        { success: false, error: 'Plan duration must be 0 (14d trial), 3, 6, 8, or 12 months' },
        { status: 400 }
      );
    }

    // Generate unique permanent slug (retry on rare collision)
    let slug = createPermanentSlug();
    for (let i = 0; i < 4; i += 1) {
      const exists = await prisma.shop.findUnique({ where: { slug }, select: { id: true } });
      if (!exists) break;
      slug = createPermanentSlug();
    }

    const now = new Date();
    const period = isTrial
      ? {
          startAt: now,
          endAt: endOfDayIST(new Date(now.getTime() + TRIAL_DAYS * 24 * 60 * 60 * 1000)),
          daysRemaining: TRIAL_DAYS,
        }
      : computeSubscriptionPeriod({ planMonths: data.planMonths, now });

    const existingOwner = await prisma.user.findUnique({
      where: { phone: normalizedPhone },
      select: { id: true },
    });

    const created = await prisma.shop.create({
      data: {
        slug,
        name: data.name.trim(),
        businessType: data.businessType,
        city: data.city.trim(),
        ownerId: existingOwner?.id ?? null,
        ownerName: data.ownerName?.trim() || null,
        ownerPhone: normalizedPhone,
        ownerEmail: data.ownerEmail?.trim().toLowerCase() || null,
        googleReviewLink:
          linkValidation.normalized ||
          `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            `${data.name.trim()} ${data.city.trim()}`
          )}`,
        defaultLanguage: data.defaultLanguage,
        placeId: data.placeId || null,
        googleRating: data.googleRating ?? null,
        googleReviewCount: data.googleReviewCount ?? null,
        status: 'active',
        trialEndsAt: isTrial ? period.endAt : null,
        subscriptions: {
          create: {
            planMonths: data.planMonths,
            isTrial,
            startAt: period.startAt,
            endAt: period.endAt,
            amount: amount ?? 0,
            status: 'active',
            daysRemaining: period.daysRemaining,
          },
        },
      },
      include: {
        subscriptions: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });

    await logActivity({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: 'SHOP_CREATED',
      entity: 'shop',
      entityId: created.id,
      details: `Created "${created.name}" (/r/${created.slug}) with ${
        isTrial ? '14-day trial' : `${data.planMonths}M plan`
      }`,
    });

    const sub = created.subscriptions[0];
    return NextResponse.json({
      success: true,
      shop: {
        ...created,
        isExpired: false,
        createdAt: created.createdAt.toISOString(),
        updatedAt: created.updatedAt.toISOString(),
        totalReviews: 0,
        totalScans: 0,
        subscription: sub
          ? {
              ...sub,
              startAt: sub.startAt.toISOString(),
              endAt: sub.endAt.toISOString(),
              createdAt: sub.createdAt.toISOString(),
              updatedAt: sub.updatedAt.toISOString(),
              daysRemaining: period.daysRemaining,
            }
          : undefined,
      },
    });
  } catch (error) {
    console.error('Failed to create shop:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create shop' },
      { status: 500 }
    );
  }
}
