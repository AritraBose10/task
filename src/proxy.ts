import { NextRequest, NextResponse } from 'next/server';

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Cron endpoint — validate shared secret header only
  if (pathname.startsWith('/api/cron/')) {
    const cronSecret = request.headers.get('x-cron-secret');
    if (cronSecret !== process.env.CRON_SECRET) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.next();
  }

  // Public routes
  if (
    pathname.startsWith('/auth') ||
    pathname.startsWith('/invite/') ||
    pathname === '/'
  ) {
    return NextResponse.next();
  }

  // Protected routes — verify session cookie presence
  const sessionCookie = request.cookies.get('__session')?.value;
  if (!sessionCookie) {
    return NextResponse.redirect(new URL('/auth', request.url));
  }

  // Role-based guards via lightweight role cookie set at sign-in time
  const roleCookie = request.cookies.get('__role')?.value;

  if (pathname.startsWith('/boss')) {
    if (roleCookie !== 'boss') {
      return NextResponse.redirect(new URL('/deck', request.url));
    }
  }

  if (pathname.startsWith('/deck')) {
    if (roleCookie !== 'employee') {
      return NextResponse.redirect(new URL('/boss', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
