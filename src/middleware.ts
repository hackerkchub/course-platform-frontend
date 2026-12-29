import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const CANONICAL_HOST = 'vidyarthiwala.live';
const WWW_CANONICAL_HOST = `www.${CANONICAL_HOST}`;

/**
 * Next.js Edge Middleware
 * 1. Enforces canonical apex host (www.vidyarthiwala.live -> https://vidyarthiwala.live) via 308 redirect
 *    in production without relying on unverified upstream proxy protocol headers (avoiding HTTP->HTTPS
 *    redirect loops when cPanel LiteSpeed/Passenger terminates TLS and connects over internal HTTP).
 *    HTTP -> HTTPS enforcement belongs at the cPanel/LiteSpeed web-server layer.
 * 2. Performs non-authoritative optimistic route redirection based on cookie presence.
 *    True cryptographic authorization is enforced server-side via requireRole() and backend API guards.
 */
export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (process.env.NODE_ENV === 'production') {
    const rawHost = (
      request.headers.get('x-forwarded-host') ||
      request.headers.get('host') ||
      request.nextUrl.host ||
      ''
    )
      .split(',')[0]
      .trim()
      .toLowerCase();
    const hostname = rawHost.split(':')[0];

    if (hostname === WWW_CANONICAL_HOST) {
      const targetUrl = new URL(`https://${CANONICAL_HOST}${pathname}${search}`);
      return NextResponse.redirect(targetUrl, 308);
    }
  }

  const hasAuthCookie =
    request.cookies.has('access_token') || request.cookies.has('refresh_token');

  // Match exact portal path segments so public routes like /instructors and /instructors/[id] are never gated.
  const isProtectedPortalRoute =
    pathname === '/student' ||
    pathname.startsWith('/student/') ||
    pathname === '/admin' ||
    pathname.startsWith('/admin/') ||
    pathname === '/counsellor' ||
    pathname.startsWith('/counsellor/') ||
    pathname === '/instructor' ||
    pathname.startsWith('/instructor/');

  if (isProtectedPortalRoute) {
    if (!hasAuthCookie) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('returnUrl', pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon\\.ico|brand/|files/).*)',
  ],
};
