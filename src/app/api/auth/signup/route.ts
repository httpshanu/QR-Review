import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/db';
import { attachSessionCookie, signSessionToken } from '@/lib/auth/session';
import { rateLimit } from '@/lib/ratelimit';
import { getClientIp, normalizeIndianPhone } from '@/lib/phone';
import { TRIAL_DAYS } from '@/lib/plans';
import {
  createPermanentSlug,
  endOfDayIST,
  validateGoogleReviewLink,
} from '@/lib/subscription';
import { SUPPORTED_LANGUAGES } from '@/types';

const signupSchema = z.object({
  shopName: z.string().min(2).max(120),
  businessType: z.string().min(2).max(40).default('restaurant'),
  city: z.string().min(2).max(80).default('Mumbai'),
  ownerName: z.string().min(2).max(80),
  ownerPhone: z.string().min(10),
  ownerEmail: z.string().email().optional().or(z.literal('')),
  googleReviewLink: z.string().optional().or(z.literal('')),
  defaultLanguage: z.enum(SUPPORTED_LANGUAGES).default('english'),
});

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = rateLimit(`signup:${ip}`, 10, 600);
  if (!rl.success) {
    return NextResponse.json(
      { success: false, error: `Too many signup attempts. Retry in ${rl.reset}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || 'Invalid signup fields',
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const phone = normalizeIndianPhone(data.ownerPhone);
    if (!phone) {
      return NextResponse.json(
        { success: false, error: 'Enter a valid 10-digit Indian mobile number' },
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

    const now = new Date();
    const trialEnd = endOfDayIST(new Date(now.getTime() + TRIAL_DAYS * 24 * 60 * 60 * 1000));
    const slug = createPermanentSlug();

    const result = await prisma.$transaction(async (tx) => {
      let user = await tx.user.findUnique({ where: { phone } });
      if (!user) {
        user = await tx.user.create({
          data: {
            phone,
            name: data.ownerName.trim(),
            email: data.ownerEmail?.trim().toLowerCase() || null,
            role: 'owner',
          },
        });
      }

      const shop = await tx.shop.create({
        data: {
          slug,
          name: data.shopName.trim(),
          businessType: data.businessType,
          city: data.city.trim(),
          ownerId: user.id,
          ownerName: data.ownerName.trim(),
          ownerPhone: phone,
          ownerEmail: data.ownerEmail?.trim().toLowerCase() || null,
          googleReviewLink:
            data.googleReviewLink?.trim() ||
            `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
              `${data.shopName.trim()} ${data.city.trim()}`
            )}`,
          defaultLanguage: data.defaultLanguage,
          status: 'active',
          trialEndsAt: trialEnd,
          subscriptions: {
            create: {
              planMonths: 0,
              isTrial: true,
              startAt: now,
              endAt: trialEnd,
              amount: 0,
              status: 'active',
              daysRemaining: TRIAL_DAYS,
            },
          },
        },
      });

      return { user, shop };
    });

    const token = await signSessionToken({
      userId: result.user.id,
      role: 'owner',
      email: result.user.email,
      phone: result.user.phone,
      name: result.user.name,
    });

    const res = NextResponse.json({
      success: true,
      shop: { id: result.shop.id, slug: result.shop.slug, name: result.shop.name },
    });
    attachSessionCookie(res, token);
    return res;
  } catch (error) {
    console.error('Signup error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create your account' },
      { status: 500 }
    );
  }
}
