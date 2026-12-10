import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/db';
import { requireShopAccess } from '@/lib/auth/admin-guard';
import { getClientIp } from '@/lib/phone';
import { rateLimit } from '@/lib/ratelimit';
import { getShopAccess } from '@/lib/subscription';

const feedbackSchema = z.object({
  shopId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  message: z.string().min(3).max(1500),
  customerName: z.string().max(80).optional(),
  customerPhone: z.string().max(20).optional(),
});

const patchSchema = z.object({
  id: z.string().min(1),
  shopId: z.string().min(1),
  resolved: z.boolean(),
});

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = rateLimit(`feedback:${ip}`, 10, 60);
  if (!rl.success) {
    return NextResponse.json(
      { success: false, error: 'Too many submissions. Please try again shortly.' },
      { status: 429 }
    );
  }

  try {
    const raw = await req.json();
    const parsed = feedbackSchema.safeParse({
      ...raw,
      rating: raw?.rating !== undefined ? Number(raw.rating) : 3,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Please enter your feedback' },
        { status: 400 }
      );
    }

    const shop = await prisma.shop.findUnique({
      where: { id: parsed.data.shopId },
      include: {
        subscriptions: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });
    if (!shop || getShopAccess(shop) !== 'ACTIVE') {
      return NextResponse.json(
        { success: false, error: 'Shop review link is paused or expired' },
        { status: 403 }
      );
    }

    const fb = await prisma.privateFeedback.create({
      data: {
        shopId: shop.id,
        rating: parsed.data.rating,
        message: parsed.data.message.trim(),
        customerName: parsed.data.customerName?.trim() || null,
        customerPhone: parsed.data.customerPhone?.trim() || null,
      },
    });

    await prisma.scanEvent.create({
      data: {
        shopId: shop.id,
        eventType: 'private_feedback',
        rating: parsed.data.rating,
      },
    });

    return NextResponse.json({ success: true, feedback: fb });
  } catch (error) {
    console.error('Private feedback error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to submit feedback' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const raw = await req.json();
    const parsed = patchSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: 'Invalid request' }, { status: 400 });
    }

    const access = await requireShopAccess(req, parsed.data.shopId, 'id');
    if (access.error) return access.error;

    const updated = await prisma.privateFeedback.updateMany({
      where: { id: parsed.data.id, shopId: parsed.data.shopId },
      data: { resolved: parsed.data.resolved },
    });

    return NextResponse.json({ success: true, updated: updated.count });
  } catch (error) {
    console.error('Update private feedback error:', error);
    return NextResponse.json({ success: false, error: 'Failed to update feedback' }, { status: 500 });
  }
}
