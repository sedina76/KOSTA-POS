import { NextRequest, NextResponse } from 'next/server';
import { recordAuditEvent } from '@/lib/audit';
import { authorizeApi } from '@/lib/auth';
import { parseStoredOrderItems } from '@/lib/orders';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await authorizeApi('admin', 'cashier');
  if ('response' in auth) return auth.response;

  const body = await req.json().catch(() => ({}));
  const note = String(body?.note || '').trim();
  if (!note) {
    return NextResponse.json({ error: 'Void reason is required' }, { status: 400 });
  }

  const { id: idStr } = await params;
  const id = Number(idStr);

  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) {
    return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  }

  const parsed = parseStoredOrderItems(order.items);
  if (parsed.status !== 'completed') {
    return NextResponse.json({ error: 'Only completed orders can be voided' }, { status: 400 });
  }

  const updated = await prisma.order.update({
    where: { id },
    data: {
      items: JSON.stringify({
        ...parsed,
        status: 'void',
        statusMeta: {
          at: new Date().toISOString(),
          by: {
            id: auth.session.id,
            name: auth.session.name,
            username: auth.session.username,
            role: auth.session.role,
          },
          note,
        },
      }),
    },
  });

  recordAuditEvent('order.voided', {
    orderId: id,
    actorId: auth.session.id,
    actorUsername: auth.session.username,
    note,
  }, 'warn');

  return NextResponse.json(updated);
}
