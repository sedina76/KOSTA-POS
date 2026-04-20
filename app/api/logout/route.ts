import { NextResponse } from 'next/server';
import { recordAuditEvent } from '@/lib/audit';
import { SESSION_COOKIE_NAME, sessionCookieOptions } from '@/lib/session';

export async function POST() {
  recordAuditEvent('auth.logout', {});
  const response = NextResponse.json({ success: true });
  response.cookies.set(SESSION_COOKIE_NAME, '', {
    ...sessionCookieOptions,
    maxAge: 0,
  });
  return response;
}
