import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const CANONICAL_HOST = 'vidyarthiwala.live';

/**
 * Next.js Edge Middleware
 * 1. Enforces canonical production origin (https://vidyarthiwala.live) via 308 redirect
 *    whenever production traffic arrives over plain HTTP or the www subdomain.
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
    const forwardedProto = (request.headers.get('x-forwarded-proto') || '')
      .split(',')[0]
      .trim()
      .toLowerCase();
    const forwardedSsl = (request.headers.get('x-forwarded-ssl') || '').trim().toLowerCase();
    const forwardedPort = (request.headers.get('x-forwarded-port') || '')
      .split(',')[0]
      .trim();
    const isProxyTls =
      forwardedProto === 'https' || forwardedSsl === 'on' || forwardedPort === '443';

    const isKnownProdHost =
      hostname === CANONICAL_HOST || hostname === `www.${CANONICAL_HOST}`;

    // Redirect www -> apex unconditionally; redirect HTTP -> HTTPS only when the upstream proxy
    // explicitly reports plain HTTP and no TLS proxy header is present (safe for Apache/Passenger).
    const isExplicitHttp = forwardedProto === 'http' && !isProxyTls;
    if (isKnownProdHost && (hostname !== CANONICAL_HOST || isExplicitHttp)) {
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
