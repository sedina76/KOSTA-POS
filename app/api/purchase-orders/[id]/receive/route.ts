import { NextRequest, NextResponse } from 'next/server';
import { recordAuditEvent } from '@/lib/audit';
import { authorizeApi } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await authorizeApi('admin');
  if ('response' in auth) return auth.response;

  try {
    const { id: idStr } = await params;
    const id = Number(idStr);

    const purchaseOrder = await prisma.purchaseOrder.findUnique({
      where: { id },
      include: {
        lines: true,
      },
    });

    if (!purchaseOrder) {
      return NextResponse.json({ error: 'Purchase order not found' }, { status: 404 });
    }

    if (purchaseOrder.status === 'received') {
      return NextResponse.json({ error: 'Purchase order already received' }, { status: 400 });
    }

    if (purchaseOrder.lines.length === 0) {
      return NextResponse.json({ error: 'Purchase order has no lines' }, { status: 400 });
    }

    await prisma.$transaction(async (tx) => {
      await tx.purchaseOrder.update({
        where: { id },
        data: { status: 'received' },
      });

      for (const line of purchaseOrder.lines) {
        await tx.inventoryTransaction.create({
          data: {
            productId: line.productId,
            change: line.quantity,
            reason: `PO #${purchaseOrder.id} received`,
          },
        });

        await tx.product.update({
          where: { id: line.productId },
          data: {
            stock: { increment: line.quantity },
          },
        });
      }
    });

    const updated = await prisma.purchaseOrder.findUnique({
      where: { id },
      include: {
        supplier: true,
        lines: {
          include: { product: true },
        },
      },
    });

    recordAuditEvent('purchase_order.received', {
      purchaseOrderId: id,
      actorId: auth.session.id,
      actorUsername: auth.session.username,
      lineCount: purchaseOrder.lines.length,
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('purchase-orders/[id]/receive POST error:', error);
    return NextResponse.json({ error: 'Failed to receive purchase order' }, { status: 500 });
  }
}
