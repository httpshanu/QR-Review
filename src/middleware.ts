import { NextRequest, NextResponse } from 'next/server';
import { getSessionFromRequest } from '@/lib/auth/session';

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const session = await getSessionFromRequest(req);

  if (pathname === '/admin/login') {
    if (session?.role === 'admin') {
      return NextResponse.redirect(new URL('/admin', req.url));
    }
    return NextResponse.next();
  }

  if (pathname === '/owner/login') {
    if (session?.role === 'owner' || session?.role === 'admin') {
      return NextResponse.redirect(new URL('/owner', req.url));
    }
    return NextResponse.next();
  }

  if (pathname.startsWith('/admin')) {
    if (!session) {
      return NextResponse.redirect(new URL('/admin/login', req.url));
    }
    if (session.role !== 'admin') {
      return NextResponse.redirect(new URL('/owner', req.url));
    }
    return NextResponse.next();
  }

  if (pathname.startsWith('/owner')) {
    if (!session) {
      return NextResponse.redirect(new URL('/owner/login', req.url));
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/owner/:path*'],
};
