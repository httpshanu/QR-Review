import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import prisma from '@/lib/db';
import { attachSessionCookie, signSessionToken } from '@/lib/auth/session';
import { rateLimit } from '@/lib/ratelimit';
import { getClientIp } from '@/lib/phone';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(4),
});

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = rateLimit(`admin_login:${ip}`, 10, 300);
  if (!rl.success) {
    return NextResponse.json(
      { success: false, error: `Too many login attempts. Try again in ${rl.reset}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: 'Valid email and password are required' },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || user.role !== 'admin' || !user.passwordHash) {
      return NextResponse.json(
        { success: false, error: 'Invalid admin credentials' },
        { status: 401 }
      );
    }

    const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { success: false, error: 'Invalid admin credentials' },
        { status: 401 }
      );
    }

    const token = await signSessionToken({
      userId: user.id,
      role: 'admin',
      email: user.email,
      name: user.name,
    });

    const res = NextResponse.json({
      success: true,
      user: { id: user.id, email: user.email, name: user.name, role: 'admin' },
    });
    attachSessionCookie(res, token);
    return res;
  } catch (error) {
    console.error('Admin login error:', error);
    return NextResponse.json(
      { success: false, error: 'Authentication failed' },
      { status: 500 }
    );
  }
}
