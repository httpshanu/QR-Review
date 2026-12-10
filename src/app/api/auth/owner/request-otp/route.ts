import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/db';
import { rateLimit } from '@/lib/ratelimit';
import { getClientIp, normalizeIndianPhone } from '@/lib/phone';

const requestSchema = z.object({
  phone: z.string().min(10),
});

function hashOtp(phone: string, code: string): string {
  const salt = process.env.JWT_SECRET || 'dev-otp-salt';
  return crypto.createHash('sha256').update(`${phone}:${code}:${salt}`).digest('hex');
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const ipRl = rateLimit(`otp_ip:${ip}`, 15, 300);
  if (!ipRl.success) {
    return NextResponse.json(
      { success: false, error: `Too many requests. Retry in ${ipRl.reset}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = requestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: 'Valid 10-digit mobile number required' },
        { status: 400 }
      );
    }

    const phone = normalizeIndianPhone(parsed.data.phone);
    if (!phone) {
      return NextResponse.json(
        { success: false, error: 'Enter a valid 10-digit Indian mobile number' },
        { status: 400 }
      );
    }

    const phoneRl = rateLimit(`otp_phone:${phone}`, 5, 300);
    if (!phoneRl.success) {
      return NextResponse.json(
        { success: false, error: `OTP cooldown active. Retry in ${phoneRl.reset}s.` },
        { status: 429 }
      );
    }

    const code = String(crypto.randomInt(100000, 999999));
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    const existingUser = await prisma.user.findUnique({ where: { phone } });

    await prisma.otpCode.create({
      data: {
        phone,
        codeHash: hashOtp(phone, code),
        purpose: 'login',
        expiresAt,
        userId: existingUser?.id,
      },
    });

    // Optional SMS/WhatsApp provider webhook integration
    const smsWebhook = process.env.OTP_WEBHOOK_URL;
    if (smsWebhook) {
      await fetch(smsWebhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone,
          message: `Your QR Review Booster verification code is ${code}. Valid for 5 minutes.`,
        }),
      }).catch((err) => console.warn('OTP webhook dispatch warning:', err));
    }

    const isDev = process.env.NODE_ENV !== 'production';
    return NextResponse.json({
      success: true,
      message: 'Verification code sent',
      ...(isDev ? { devOtp: code } : {}),
    });
  } catch (error) {
    console.error('Request OTP error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to send verification code' },
      { status: 500 }
    );
  }
}
