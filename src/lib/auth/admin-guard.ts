import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionFromRequest, SessionPayload, UserRole } from './session';

export async function requireAuth(
  req: NextRequest | Request,
  allowedRoles?: UserRole[]
): Promise<
  | { session: SessionPayload; error: null }
  | { session: null; error: NextResponse }
> {
  const session = await getSessionFromRequest(req);
  if (!session) {
    return {
      session: null,
      error: NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      ),
    };
  }

  if (allowedRoles && !allowedRoles.includes(session.role)) {
    return {
      session: null,
      error: NextResponse.json(
        { success: false, error: 'Forbidden: insufficient permissions' },
        { status: 403 }
      ),
    };
  }

  return { session, error: null };
}

export async function adminGuard(req: NextRequest | Request): Promise<NextResponse | null> {
  const { error } = await requireAuth(req, ['admin']);
  return error;
}

/**
 * Verify that the authenticated user is either an admin or the owner of the target shop.
 */
export async function requireShopAccess(
  req: NextRequest | Request,
  identifier: string,
  by: 'id' | 'slug' = 'id'
) {
  const auth = await requireAuth(req);
  if (auth.error) {
    return { session: null, shop: null, error: auth.error };
  }

  const shop = await prisma.shop.findUnique({
    where: by === 'slug' ? { slug: identifier } : { id: identifier },
    include: {
      subscriptions: {
        orderBy: { createdAt: 'desc' },
        take: 1,
      },
    },
  });

  if (!shop) {
    return {
      session: null,
      shop: null,
      error: NextResponse.json({ success: false, error: 'Shop not found' }, { status: 404 }),
    };
  }

  if (auth.session.role === 'admin') {
    return { session: auth.session, shop, error: null };
  }

  const matchesOwnerId = shop.ownerId && shop.ownerId === auth.session.userId;
  const matchesOwnerPhone = auth.session.phone && shop.ownerPhone === auth.session.phone;

  if (!matchesOwnerId && !matchesOwnerPhone) {
    return {
      session: null,
      shop: null,
      error: NextResponse.json(
        { success: false, error: 'Forbidden: you do not own this shop' },
        { status: 403 }
      ),
    };
  }

  if (!shop.ownerId && matchesOwnerPhone) {
    await prisma.shop.update({
      where: { id: shop.id },
      data: { ownerId: auth.session.userId },
    });
  }

  return { session: auth.session, shop, error: null };
}
