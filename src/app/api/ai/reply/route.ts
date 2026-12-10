import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/db';
import { callConfiguredLlm, generateOwnerReply } from '@/lib/ai';
import { requireAuth } from '@/lib/auth/admin-guard';
import { getClientIp } from '@/lib/phone';
import { rateLimit } from '@/lib/ratelimit';

const replySchema = z.object({
  reviewId: z.string().optional(),
  shopName: z.string().max(120).optional(),
  reviewText: z.string().min(1).max(1500),
  rating: z.number().int().min(1).max(5).default(5),
  exclude: z.string().max(1500).default(''),
});

const OWNER_REPLY_POOL: Record<'positive' | 'neutral' | 'critical', string[]> = {
  positive: [
    'Thank you so much for your wonderful words and 5-star rating! We are thrilled to serve you and look forward to welcoming you again soon.',
    'Thank you for taking the time to share your feedback! Your compliments truly motivate our entire staff. Visit us again soon!',
    'We are delighted to hear you loved your experience with us! Serving happy guests like you is our greatest reward. Thank you!',
    'Thank you for the glowing review! We strive to deliver top-notch quality and warmth every day. See you again very soon!',
  ],
  neutral: [
    'Thank you for your valuable feedback! We appreciate you taking the time to review us and are already working on refining our service speed.',
    'Thank you for visiting us and sharing your review. We take all guest suggestions seriously and look forward to offering you an even better experience next time.',
  ],
  critical: [
    'We sincerely apologize for the inconvenience during your visit. Customer satisfaction is our highest priority. Please contact our management team directly so we can resolve this and make it right.',
    'We are truly sorry that your visit did not meet your expectations. We would love the opportunity to connect with you directly to address your concerns and make amends.',
  ],
};

export async function POST(request: Request) {
  const auth = await requireAuth(request);
  if (auth.error) return auth.error;

  const ip = getClientIp(request);
  const rl = rateLimit(`ai_reply:${ip}`, 30, 60);
  if (!rl.success) {
    return NextResponse.json(
      { success: false, error: `Rate limit exceeded. Try again in ${rl.reset}s.` },
      { status: 429 }
    );
  }

  try {
    const raw = await request.json();
    const parsed = replySchema.safeParse({
      ...raw,
      rating: raw?.rating !== undefined ? Number(raw.rating) : 5,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: 'reviewText is required' },
        { status: 400 }
      );
    }

    const { reviewId, shopName, reviewText, rating, exclude } = parsed.data;
    const prompt = `Write a polite, concise, warm 2-sentence Google Business Profile owner reply${
      shopName ? ` on behalf of "${shopName}"` : ''
    } to this ${rating}-star customer review: "${reviewText}". Do NOT repeat this previous reply: "${exclude}". Return ONLY the plain reply text.`;

    const llm = await callConfiguredLlm(prompt);
    let replyText =
      llm.text && llm.text.toLowerCase() !== exclude.trim().toLowerCase() ? llm.text : null;
    const provider = replyText ? llm.provider : 'fallback-pool';

    if (!replyText) {
      const type = rating >= 4 ? 'positive' : rating === 3 ? 'neutral' : 'critical';
      const pool = OWNER_REPLY_POOL[type];
      const filtered = pool.filter((r) => r.trim().toLowerCase() !== exclude.trim().toLowerCase());
      const candidates = filtered.length > 0 ? filtered : pool;
      replyText = candidates[Math.floor(Math.random() * candidates.length)] || generateOwnerReply(reviewText, rating);
    }

    if (reviewId) {
      const review = await prisma.review.findUnique({
        where: { id: reviewId },
        include: { shop: true },
      });
      if (
        review &&
        (auth.session.role === 'admin' ||
          review.shop.ownerId === auth.session.userId ||
          (auth.session.phone && review.shop.ownerPhone === auth.session.phone))
      ) {
        await prisma.review.update({
          where: { id: reviewId },
          data: { aiReply: replyText },
        });
      }
    }

    return NextResponse.json({ success: true, replyText, provider });
  } catch (error) {
    console.error('Owner reply generation error:', error);
    return NextResponse.json(
      {
        success: true,
        replyText: 'Thank you so much for your review! We look forward to welcoming you back soon.',
        provider: 'emergency-fallback',
      },
      { status: 200 }
    );
  }
}
