import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/db';
import { getClientIp } from '@/lib/phone';
import { rateLimit } from '@/lib/ratelimit';

const trackSchema = z.object({
  shopId: z.string().min(1),
  eventType: z.enum([
    'scan',
    'rating_selected',
    'copied',
    'google_redirect',
    'private_feedback',
  ]),
  rating: z.number().int().min(1).max(5).optional(),
});

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = rateLimit(`track:${ip}`, 60, 60);
  if (!rl.success) {
    return NextResponse.json({ success: false, error: 'Too many events' }, { status: 429 });
  }

  try {
    const raw = await req.json();
    const parsed = trackSchema.safeParse({
      ...raw,
      rating: raw?.rating !== undefined ? Number(raw.rating) : undefined,
    });
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: 'Invalid event payload' }, { status: 400 });
    }

    const salt = process.env.IP_HASH_SALT || 'qr-review-ip-salt';
    const ipHash = crypto.createHash('sha256').update(`${ip}:${salt}`).digest('hex').slice(0, 16);
    const userAgent = req.headers.get('user-agent')?.slice(0, 200) || null;

    const shop = await prisma.shop.findUnique({
      where: { id: parsed.data.shopId },
      select: { id: true },
    });
    if (!shop) {
      return NextResponse.json({ success: false, error: 'Shop not found' }, { status: 404 });
    }

    await prisma.scanEvent.create({
      data: {
        shopId: shop.id,
        eventType: parsed.data.eventType,
        rating: parsed.data.rating ?? null,
        ipHash,
        userAgent,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Track event error:', error);
    return NextResponse.json({ success: false, error: 'Failed to track event' }, { status: 500 });
  }
}
