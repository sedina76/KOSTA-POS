import { NextRequest, NextResponse } from 'next/server';
import { authorizeApi } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

type PurchaseOrderLineInput = {
  productId: number;
  quantity: number;
  unitCost: number;
  lineTotal: number;
};

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await authorizeApi('admin');
  if ('response' in auth) return auth.response;

  try {
    const { id: idStr } = await params;
    const id = Number(idStr);
    const po = await prisma.purchaseOrder.findUnique({
      where: { id },
      include: {
        supplier: true,
        lines: {
          include: { product: true },
        },
      },
    });
    if (!po) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json(po);
  } catch (err) {
    console.error('purchase-orders/[id] GET error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await authorizeApi('admin');
  if ('response' in auth) return auth.response;

  try {
    const { id: idStr } = await params;
    const id = Number(idStr);
    const body = (await req.json()) as { supplierId?: unknown; status?: string; lines?: unknown };
    const lines = Array.isArray(body.lines) ? body.lines : [];
    const normalizedLines: PurchaseOrderLineInput[] = lines.map((line) => {
      const parsedLine = line as Record<string, unknown>;
      const productId = Number(parsedLine.productId);
      const quantity = Number(parsedLine.quantity);
      const unitCost = Number(parsedLine.unitCost);
      const lineTotal = quantity * unitCost;
      return { productId, quantity, unitCost, lineTotal };
    });

    const total = normalizedLines.reduce((sum, line) => sum + line.lineTotal, 0);

    const updated = await prisma.purchaseOrder.update({
      where: { id },
      data: {
        supplierId: Number(body.supplierId),
        total,
        status: body.status,
        lines: {
          deleteMany: {},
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
    return NextResponse.json(updated);
  } catch (err) {
    console.error('purchase-orders/[id] PUT error:', err);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await authorizeApi('admin');
  if ('response' in auth) return auth.response;

  try {
    const { id: idStr } = await params;
    const id = Number(idStr);
    await prisma.purchaseOrder.delete({ where: { id } });
    return NextResponse.json(null, { status: 204 });
  } catch (err) {
    console.error('purchase-orders/[id] DELETE error:', err);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
