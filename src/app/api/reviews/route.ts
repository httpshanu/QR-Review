import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/db';
import { requireAuth, requireShopAccess } from '@/lib/auth/admin-guard';
import { getClientIp } from '@/lib/phone';
import { rateLimit } from '@/lib/ratelimit';
import { getShopAccess } from '@/lib/subscription';
import { SUPPORTED_LANGUAGES } from '@/types';

export const dynamic = 'force-dynamic';

const createReviewSchema = z.object({
  shopId: z.string().min(1),
  rating: z.number().int().min(1).max(5).default(5),
  generatedText: z.string().max(1500).optional(),
  finalText: z.string().max(1500).optional(),
  customerName: z.string().max(80).optional(),
  language: z.enum(SUPPORTED_LANGUAGES).default('english'),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const shopId = searchParams.get('shopId');

  if (shopId) {
    const access = await requireShopAccess(request, shopId, 'id');
    if (access.error) return access.error;

    const reviews = await prisma.review.findMany({
      where: { shopId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return NextResponse.json({ success: true, reviews });
  }

  const auth = await requireAuth(request);
  if (auth.error) return auth.error;

  try {
    const whereClause =
      auth.session.role === 'admin'
        ? undefined
        : {
            shop: {
              OR: [
                { ownerId: auth.session.userId },
                ...(auth.session.phone ? [{ ownerPhone: auth.session.phone }] : []),
              ],
            },
          };

    const reviews = await prisma.review.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return NextResponse.json({ success: true, reviews });
  } catch (error) {
    console.error('Failed to get reviews:', error);
    return NextResponse.json(
      { success: false, error: 'Database query failed' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = rateLimit(`reviews_post:${ip}`, 20, 60);
  if (!rl.success) {
    return NextResponse.json(
      { success: false, error: 'Too many submissions. Please wait a moment.' },
      { status: 429 }
    );
  }

  try {
    const raw = await request.json();
    const parsed = createReviewSchema.safeParse({
      ...raw,
      rating: raw?.rating !== undefined ? Number(raw.rating) : 5,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Invalid review payload' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const shop = await prisma.shop.findUnique({
      where: { id: data.shopId },
      include: {
        subscriptions: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });

    if (!shop || getShopAccess(shop) !== 'ACTIVE') {
      return NextResponse.json(
        { success: false, error: 'Active subscription required for this shop' },
        { status: 403 }
      );
    }

    const text = (data.finalText || data.generatedText || 'Positive customer review').trim();
    const review = await prisma.review.create({
      data: {
        shopId: shop.id,
        rating: data.rating,
        generatedText: (data.generatedText || text).trim(),
        finalText: text,
        customerName: data.customerName?.trim() || 'Verified Guest',
        language: data.language,
        isPositive: data.rating >= 4,
        copiedAt: new Date(),
      },
    });

    return NextResponse.json({ success: true, review });
  } catch (error) {
    console.error('Failed to create review in DB:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to record review' },
      { status: 500 }
    );
  }
}
