import { prisma } from "../../../lib/prisma";
import { authorizeApi } from '@/lib/auth';
import { recordAuditEvent } from '@/lib/audit';
import { fromCents, toCents } from '@/lib/money';

type RawOrderLine = {
  id?: number;
  name?: string;
  quantity?: number | string;
  price?: number | string;
};

type ParsedOrderLine = {
  id?: number;
  name: string;
  quantity: number;
  price: number;
  lineTotal: number;
  unitPriceCents: number;
  lineTotalCents: number;
};

export async function POST(request: Request) {
  const auth = await authorizeApi('admin', 'cashier');
  if ('response' in auth) return auth.response;

  try {
    const body = (await request.json()) as { items?: unknown; method?: unknown };

    const rawItems = Array.isArray(body.items) ? (body.items as RawOrderLine[]) : [];
    const items = rawItems
      .map((line): ParsedOrderLine => {
        const name = String(line?.name || '').trim();
        const quantity = Number.parseInt(String(line?.quantity ?? 0), 10);
        const unitPriceCents = toCents(Number(line?.price ?? 0));
        const lineTotalCents = unitPriceCents * quantity;

        return {
          id: typeof line?.id === 'number' ? line.id : undefined,
          name,
          quantity,
          price: fromCents(unitPriceCents),
          lineTotal: fromCents(lineTotalCents),
          unitPriceCents,
          lineTotalCents,
        };
      })
      .filter((line) => line.name && line.quantity > 0 && line.unitPriceCents >= 0);

    if (items.length === 0) {
      return Response.json({ error: 'At least one valid item is required' }, { status: 400 });
    }

    const totalCents = items.reduce((sum, line) => sum + line.lineTotalCents, 0);
    const total = fromCents(totalCents);
    const method = String(body.method ?? "EVC");

    const order = await prisma.order.create({
      data: {
        items: JSON.stringify({
          items,
          method,
          status: 'completed',
          operator: {
            id: auth.session.id,
            name: auth.session.name,
            username: auth.session.username,
            role: auth.session.role,
          },
          totalCents,
        }),
        total,
      },
    });

    recordAuditEvent('order.created', {
      orderId: order.id,
      operatorId: auth.session.id,
      operatorUsername: auth.session.username,
      role: auth.session.role,
      itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
      totalCents,
      method,
    });

    return Response.json(order, { status: 201 });
  } catch (error: unknown) {
    console.error("POST /api/orders failed:", error);
    const message = error instanceof Error ? error.message : "Failed to save order";

    return Response.json(
      { error: message },
      { status: 500 }
    );
  }
}