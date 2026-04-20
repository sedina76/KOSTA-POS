import { NextRequest, NextResponse } from 'next/server';
import { authorizeApi } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

type PurchaseOrderLineInput = {
  productId: number;
  quantity: number;
  unitCost: number;
  lineTotal: number;
};

function getRangeStart(range: string | null) {
  if (range === '7d' || range === '30d') {
    const days = range === '7d' ? 7 : 30;
    return new Date(Date.now() - (days - 1) * 24 * 60 * 60 * 1000);
  }
  return null;
}

// GET: List all purchase orders
export async function GET(req: NextRequest) {
  const auth = await authorizeApi('admin');
  if ('response' in auth) return auth.response;

  const range = req.nextUrl.searchParams.get('range');
  const rangeStart = getRangeStart(range);
  const purchaseOrders = await prisma.purchaseOrder.findMany({
    where: rangeStart ? { createdAt: { gte: rangeStart } } : undefined,
    include: {
      supplier: true,
      lines: {
        include: { product: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json(purchaseOrders);
}

// POST: Create a new purchase order
export async function POST(req: NextRequest) {
  const auth = await authorizeApi('admin');
  if ('response' in auth) return auth.response;

  try {
    const data = (await req.json()) as { supplierId?: unknown; lines?: unknown; status?: string };
    const supplierId = Number(data.supplierId);
    const lines = Array.isArray(data.lines) ? data.lines : [];

    if (!supplierId) {
      return NextResponse.json({ error: 'Supplier is required' }, { status: 400 });
    }

    if (lines.length === 0) {
      return NextResponse.json({ error: 'At least one line item is required' }, { status: 400 });
    }

    const normalizedLines: PurchaseOrderLineInput[] = lines.map((line) => {
      const parsedLine = line as Record<string, unknown>;
      const productId = Number(parsedLine.productId);
      const quantity = Number(parsedLine.quantity);
      const unitCost = Number(parsedLine.unitCost);
      const lineTotal = quantity * unitCost;

      return { productId, quantity, unitCost, lineTotal };
    });

    if (normalizedLines.some((line) => !line.productId || !line.quantity || line.unitCost < 0)) {
      return NextResponse.json({ error: 'Invalid line item data' }, { status: 400 });
    }

    const total = normalizedLines.reduce((sum, line) => sum + line.lineTotal, 0);

    const purchaseOrder = await prisma.purchaseOrder.create({
      data: {
        supplierId,
        total,
        status: data.status ?? 'pending',
        lines: {
          create: normalizedLines,
        },
      },
      include: {
        supplier: true,
        lines: {
          include: { product: true },
        },
      },
    });

    return NextResponse.json(purchaseOrder, { status: 201 });
  } catch (error) {
    console.error('purchase-orders POST error:', error);
    return NextResponse.json({ error: 'Failed to create purchase order' }, { status: 500 });
  }
}
