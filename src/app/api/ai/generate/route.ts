import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/db';
import { generateAiReviewWithMeta } from '@/lib/ai';
import { getClientIp } from '@/lib/phone';
import { rateLimit } from '@/lib/ratelimit';
import { getShopAccess } from '@/lib/subscription';
import { SUPPORTED_LANGUAGES } from '@/types';

const generateSchema = z.object({
  shopId: z.string().optional(),
  slug: z.string().optional(),
  sessionId: z.string().max(100).optional(),
  shopName: z.string().min(1).max(120),
  businessType: z.string().max(40).default('restaurant'),
  city: z.string().max(80).default('Mumbai'),
  rating: z.number().int().min(1).max(5).default(5),
  language: z.enum(SUPPORTED_LANGUAGES).default('english'),
  exclude: z.string().max(1500).default(''),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = rateLimit(`ai_generate:${ip}`, 30, 60);
  if (!rl.success) {
    return NextResponse.json(
      { success: false, error: `Rate limit exceeded. Try again in ${rl.reset}s.` },
      { status: 429 }
    );
  }

  try {
    const raw = await request.json();
    const parsed = generateSchema.safeParse({
      ...raw,
      rating: raw?.rating !== undefined ? Number(raw.rating) : 5,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: 'Invalid generate parameters' },
        { status: 400 }
      );
    }

    const { shopId, slug, sessionId, shopName, businessType, city, rating, language, exclude } =
      parsed.data;

    // Enforce active subscription gate before spending LLM tokens
    if (shopId || slug) {
      const shop = await prisma.shop.findUnique({
        where: slug ? { slug } : { id: shopId },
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
    }

    // Per-session regeneration cap (allows initial load + star changes + up to 3 regens cleanly)
    if (sessionId) {
      const sessionRl = rateLimit(`ai_session:${sessionId}:${shopId || slug || 'pub'}`, 8, 600);
      if (!sessionRl.success) {
        return NextResponse.json(
          {
            success: false,
            error: 'Regeneration limit reached for this session. You can edit the text directly below.',
          },
          { status: 429 }
        );
      }
    }

    const result = await generateAiReviewWithMeta({
      shopName,
      businessType,
      city,
      rating,
      language,
      exclude,
    });

    return NextResponse.json({
      success: true,
      reviewText: result.reviewText,
      provider: result.provider,
    });
  } catch (error) {
    console.error('AI generation error:', error);
    return NextResponse.json({
      success: true,
      reviewText: 'Great experience and wonderful service! Definitely visiting again soon.',
      provider: 'emergency-fallback',
    });
  }
}
