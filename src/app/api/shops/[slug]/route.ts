import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/db';
import { requireShopAccess } from '@/lib/auth/admin-guard';
import { logActivity } from '@/lib/activity';
import { getSessionFromRequest } from '@/lib/auth/session';
import { normalizeIndianPhone } from '@/lib/phone';
import { computeDaysRemaining, getPlanPrice } from '@/lib/plans';
import {
  computeSubscriptionPeriod,
  getShopAccess,
  validateGoogleReviewLink,
} from '@/lib/subscription';
import { SUPPORTED_LANGUAGES } from '@/types';

const patchShopSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  businessType: z.string().min(2).max(40).optional(),
  city: z.string().min(2).max(80).optional(),
  ownerName: z.string().max(80).optional(),
  ownerPhone: z.string().min(10).optional(),
  ownerEmail: z.string().email().optional().or(z.literal('')),
  googleReviewLink: z.string().optional(),
  defaultLanguage: z.enum(SUPPORTED_LANGUAGES).optional(),
  logoUrl: z.string().url().optional().or(z.literal('')),
  bannerUrl: z.string().url().optional().or(z.literal('')),
  placeId: z.string().max(120).optional().nullable(),
  googleRating: z.number().min(1).max(5).optional().nullable(),
  googleReviewCount: z.number().int().min(0).optional().nullable(),
  status: z.enum(['active', 'disabled']).optional(),
  renewMonths: z.number().int().optional(),
  renewFrom: z.enum(['expiry', 'today']).optional(),
});

export async function GET(
  request: Request,
  { params }: { params: { slug: string } }
) {
  try {
    const slug = params.slug;
    const session = await getSessionFromRequest(request);

    const shop = await prisma.shop.findUnique({
      where: { slug },
      include: {
        subscriptions: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });

    if (!shop) {
      return NextResponse.json(
        { success: false, error: 'Shop not found' },
        { status: 404 }
      );
    }

    const now = new Date();
    const sub = shop.subscriptions[0];
    const daysRemaining = sub ? computeDaysRemaining(sub.endAt, now) : 0;
    const access = getShopAccess(shop, now);
    const isExpired = access !== 'ACTIVE';

    const isPrivileged =
      session &&
      (session.role === 'admin' ||
        (shop.ownerId && shop.ownerId === session.userId) ||
        (session.phone && shop.ownerPhone === session.phone));

    if (!isPrivileged) {
      // Public QR view (/r/[slug]): never leak owner phone/email or customer records
      return NextResponse.json({
        success: true,
        shop: {
          id: shop.id,
          slug: shop.slug,
          name: shop.name,
          businessType: shop.businessType,
          city: shop.city,
          googleReviewLink: shop.googleReviewLink,
          defaultLanguage: shop.defaultLanguage,
          googleRating: shop.googleRating,
          googleReviewCount: shop.googleReviewCount,
          logoUrl: shop.logoUrl,
          bannerUrl: shop.bannerUrl,
          status: shop.status,
          isExpired,
          subscription: sub
            ? {
                status: access === 'EXPIRED' ? 'expired' : sub.status,
                daysRemaining,
                isTrial: sub.isTrial,
              }
            : undefined,
        },
      });
    }

    const [reviews, scanCounts, privateFeedbacks, orders] = await Promise.all([
      prisma.review.findMany({
        where: { shopId: shop.id },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.scanEvent.groupBy({
        by: ['eventType'],
        where: { shopId: shop.id },
        _count: { _all: true },
      }),
      prisma.privateFeedback.findMany({
        where: { shopId: shop.id },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      prisma.paymentOrder.findMany({
        where: { shopId: shop.id },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
    ]);

    const funnel = scanCounts.reduce<Record<string, number>>((acc, row) => {
      acc[row.eventType] = row._count._all;
      return acc;
    }, {});

    return NextResponse.json({
      success: true,
      shop: {
        id: shop.id,
        slug: shop.slug,
        name: shop.name,
        businessType: shop.businessType,
        city: shop.city,
        ownerId: shop.ownerId,
        ownerName: shop.ownerName,
        ownerPhone: shop.ownerPhone,
        ownerEmail: shop.ownerEmail,
        googleReviewLink: shop.googleReviewLink,
        defaultLanguage: shop.defaultLanguage,
        placeId: shop.placeId,
        googleRating: shop.googleRating,
        googleReviewCount: shop.googleReviewCount,
        logoUrl: shop.logoUrl,
        bannerUrl: shop.bannerUrl,
        status: shop.status,
        isExpired,
        createdAt: shop.createdAt.toISOString(),
        updatedAt: shop.updatedAt.toISOString(),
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
              daysRemaining,
              createdAt: sub.createdAt.toISOString(),
            }
          : undefined,
        reviews,
        funnel,
        privateFeedbacks,
        orders,
      },
    });
  } catch (error) {
    console.error('Failed to get shop by slug:', error);
    return NextResponse.json(
      { success: false, error: 'Database query failed' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: { slug: string } }
) {
  try {
    const access = await requireShopAccess(request, params.slug, 'slug');
    if (access.error) return access.error;

    const existing = access.shop!;
    const session = access.session!;

    const raw = await request.json();
    const parsed = patchShopSchema.safeParse({
      ...raw,
      renewMonths: raw?.renewMonths !== undefined ? Number(raw.renewMonths) : undefined,
      googleRating:
        raw?.googleRating !== undefined && raw.googleRating !== '' && raw.googleRating !== null
          ? Number(raw.googleRating)
          : raw?.googleRating === null
          ? null
          : undefined,
      googleReviewCount:
        raw?.googleReviewCount !== undefined &&
        raw.googleReviewCount !== '' &&
        raw.googleReviewCount !== null
          ? Number(raw.googleReviewCount)
          : raw?.googleReviewCount === null
          ? null
          : undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Invalid update fields' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const updateData: Record<string, unknown> = {};

    if (data.name !== undefined) updateData.name = data.name.trim();
    if (data.businessType !== undefined) updateData.businessType = data.businessType;
    if (data.city !== undefined) updateData.city = data.city.trim();
    if (data.ownerName !== undefined) updateData.ownerName = data.ownerName.trim() || null;
    if (data.ownerEmail !== undefined) {
      updateData.ownerEmail = data.ownerEmail ? data.ownerEmail.trim().toLowerCase() : null;
    }
    if (data.defaultLanguage !== undefined) updateData.defaultLanguage = data.defaultLanguage;
    if (data.logoUrl !== undefined) updateData.logoUrl = data.logoUrl || null;
    if (data.bannerUrl !== undefined) updateData.bannerUrl = data.bannerUrl || null;
    if (data.placeId !== undefined) updateData.placeId = data.placeId || null;
    if (data.googleRating !== undefined) updateData.googleRating = data.googleRating;
    if (data.googleReviewCount !== undefined) {
      updateData.googleReviewCount = data.googleReviewCount;
    }

    if (data.googleReviewLink !== undefined) {
      const linkCheck = validateGoogleReviewLink(data.googleReviewLink);
      if (!linkCheck.valid) {
        return NextResponse.json(
          { success: false, error: linkCheck.error || 'Invalid Google review URL' },
          { status: 400 }
        );
      }
      if (linkCheck.normalized) {
        updateData.googleReviewLink = linkCheck.normalized;
      }
    }

    if (data.ownerPhone !== undefined) {
      const normalized = normalizeIndianPhone(data.ownerPhone);
      if (!normalized) {
        return NextResponse.json(
          { success: false, error: 'Invalid Indian mobile number' },
          { status: 400 }
        );
      }
      updateData.ownerPhone = normalized;
    }

    // Only Super Admin may toggle shop active/disabled status or force-renew without Razorpay
    if (data.status !== undefined || data.renewMonths !== undefined) {
      if (session.role !== 'admin') {
        return NextResponse.json(
          { success: false, error: 'Only admins can change status or manually renew plans' },
          { status: 403 }
        );
      }
      if (data.status !== undefined) updateData.status = data.status;
    }

    const updated = await prisma.shop.update({
      where: { slug: existing.slug },
      data: updateData,
    });

    if (data.status && data.status !== existing.status) {
      await logActivity({
        actorId: session.userId,
        actorEmail: session.email,
        action: data.status === 'disabled' ? 'SHOP_DISABLED' : 'SHOP_ENABLED',
        entity: 'shop',
        entityId: existing.id,
        details: `${data.status === 'disabled' ? 'Disabled' : 'Enabled'} "${updated.name}" (/r/${existing.slug})`,
      });
    } else if (Object.keys(updateData).length > 0 && data.renewMonths === undefined) {
      await logActivity({
        actorId: session.userId,
        actorEmail: session.email,
        action: 'SHOP_UPDATED',
        entity: 'shop',
        entityId: existing.id,
        details: `Updated profile for "${updated.name}" (/r/${existing.slug})`,
      });
    }

    let newSub = null;
    if (data.renewMonths !== undefined) {
      const amount = getPlanPrice(data.renewMonths);
      if (!amount) {
        return NextResponse.json(
          { success: false, error: 'Invalid renewal plan duration' },
          { status: 400 }
        );
      }
      const latestSub = existing.subscriptions[0];
      const period = computeSubscriptionPeriod({
        planMonths: data.renewMonths,
        existingEndAt: latestSub?.endAt ?? null,
        renewFrom: data.renewFrom ?? 'expiry',
      });

      newSub = await prisma.subscription.create({
        data: {
          shopId: existing.id,
          planMonths: data.renewMonths,
          isTrial: false,
          startAt: period.startAt,
          endAt: period.endAt,
          amount,
          status: 'active',
          daysRemaining: period.daysRemaining,
        },
      });

      await logActivity({
        actorId: session.userId,
        actorEmail: session.email,
        action: 'SUBSCRIPTION_RENEWED',
        entity: 'subscription',
        entityId: existing.id,
        details: `Renewed "${updated.name}" for ${data.renewMonths}M (₹${amount}) from ${
          data.renewFrom ?? 'expiry'
        }`,
      });
    }

    return NextResponse.json({
      success: true,
      shop: updated,
      subscription: newSub
        ? {
            ...newSub,
            startAt: newSub.startAt.toISOString(),
            endAt: newSub.endAt.toISOString(),
            createdAt: newSub.createdAt.toISOString(),
            updatedAt: newSub.updatedAt.toISOString(),
          }
        : null,
      message: 'Shop updated successfully',
    });
  } catch (error) {
    console.error('Failed to update shop:', error);
    return NextResponse.json({ success: false, error: 'Update failed' }, { status: 500 });
  }
}
