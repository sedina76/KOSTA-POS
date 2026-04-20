import { NextResponse } from 'next/server';
import { recordAuditEvent } from '@/lib/audit';
import { createSessionToken, sessionCookieOptions, type SessionRole } from '@/lib/session';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const username = String(body.username || "");
    const password = String(body.password || "");

    const demoUsers: Array<{ id: number; name: string; username: string; password: string; role: SessionRole }> = [
      { id: 1, name: "Admin User", username: "admin", password: "1234", role: "admin" },
      { id: 2, name: "Cashier User", username: "cashier", password: "1234", role: "cashier" },
    ];

    const user = demoUsers.find(
      (entry) => entry.username === username && entry.password === password,
    );

    if (!user) {
      recordAuditEvent('auth.login_failed', { username }, 'warn');
      return NextResponse.json({ error: "Invalid login" }, { status: 401 });
    }

    const response = NextResponse.json({
      id: user.id,
      name: user.name,
      username: user.username,
      role: user.role,
    });

    response.cookies.set('kosta_session', createSessionToken({
      id: user.id,
      name: user.name,
      username: user.username,
      role: user.role,
    }), sessionCookieOptions);

    recordAuditEvent('auth.login_success', {
      userId: user.id,
      username: user.username,
      role: user.role,
    });

    return response;
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Login failed" }, { status: 500 });
  }
}
