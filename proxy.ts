import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/session';

const publicPaths = new Set(['/login']);
const adminRoutePrefixes = [
  '/dashboard',
  '/employees',
  '/departments',
  '/roles',
  '/products',
  '/categories',
  '/suppliers',
  '/inventory-transactions',
  '/purchase-orders',
];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api/logout') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  if (pathname === '/api/login') {
    return NextResponse.next();
  }

  const session = verifySessionToken(request.cookies.get(SESSION_COOKIE_NAME)?.value);
  const isPublicPath = publicPaths.has(pathname);

  if (pathname.startsWith('/api')) {
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    return NextResponse.next();
  }

  if (!session && !isPublicPath) {
    const loginUrl = new URL('/login', request.url);
    if (pathname !== '/') {
      loginUrl.searchParams.set('next', pathname);
    }
    return NextResponse.redirect(loginUrl);
  }

  if (session && isPublicPath) {
    return NextResponse.redirect(new URL(session.role === 'admin' ? '/dashboard' : '/', request.url));
  }

  if (session?.role !== 'admin' && adminRoutePrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
};
