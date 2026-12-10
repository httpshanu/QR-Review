import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/db';
import { attachSessionCookie, signSessionToken } from '@/lib/auth/session';
import { rateLimit } from '@/lib/ratelimit';
import { getClientIp, normalizeIndianPhone } from '@/lib/phone';

const verifySchema = z.object({
  phone: z.string().min(10),
  otp: z.string().regex(/^\d{6}$/, 'OTP must be 6 digits'),
});

function hashOtp(phone: string, code: string): string {
  const salt = process.env.JWT_SECRET || 'dev-otp-salt';
  return crypto.createHash('sha256').update(`${phone}:${code}:${salt}`).digest('hex');
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = rateLimit(`otp_verify:${ip}`, 15, 300);
  if (!rl.success) {
    return NextResponse.json(
      { success: false, error: `Too many verification attempts. Retry in ${rl.reset}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: 'Valid phone and 6-digit OTP required' },
        { status: 400 }
      );
    }

    const phone = normalizeIndianPhone(parsed.data.phone);
    if (!phone) {
      return NextResponse.json(
        { success: false, error: 'Invalid mobile number' },
        { status: 400 }
      );
    }

    const latestOtp = await prisma.otpCode.findFirst({
      where: {
        phone,
        consumedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!latestOtp || latestOtp.attempts >= 5) {
      return NextResponse.json(
        { success: false, error: 'OTP expired or invalid. Please request a new code.' },
        { status: 401 }
      );
    }

    const expectedHash = hashOtp(phone, parsed.data.otp);
    const matches = crypto.timingSafeEqual(
      Buffer.from(latestOtp.codeHash),
      Buffer.from(expectedHash)
    );

    if (!matches) {
      await prisma.otpCode.update({
        where: { id: latestOtp.id },
        data: { attempts: { increment: 1 } },
      });
      return NextResponse.json(
        { success: false, error: 'Incorrect OTP code' },
        { status: 401 }
      );
    }

    // Consume OTP and find/create owner user + link existing shops by phone
    const user = await prisma.$transaction(async (tx) => {
      await tx.otpCode.update({
        where: { id: latestOtp.id },
        data: { consumedAt: new Date() },
      });

      let owner = await tx.user.findUnique({ where: { phone } });
      if (!owner) {
        const matchingShop = await tx.shop.findFirst({
          where: { ownerPhone: phone },
          select: { ownerName: true, ownerEmail: true },
        });
        owner = await tx.user.create({
          data: {
            phone,
            name: matchingShop?.ownerName || 'Shop Owner',
            email: matchingShop?.ownerEmail || null,
            role: 'owner',
          },
        });
      }

      await tx.shop.updateMany({
        where: { ownerPhone: phone, ownerId: null },
        data: { ownerId: owner.id },
      });

      return owner;
    });

    const token = await signSessionToken({
      userId: user.id,
      role: user.role === 'admin' ? 'admin' : 'owner',
      email: user.email,
      phone: user.phone,
      name: user.name,
    });

    const res = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        phone: user.phone,
        name: user.name,
        role: user.role,
      },
    });
    attachSessionCookie(res, token);
    return res;
  } catch (error) {
    console.error('Verify OTP error:', error);
    return NextResponse.json(
      { success: false, error: 'OTP verification failed' },
      { status: 500 }
    );
  }
}
