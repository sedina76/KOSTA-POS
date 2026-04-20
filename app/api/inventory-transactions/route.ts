import { NextRequest, NextResponse } from 'next/server';
import { authorizeApi } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

function getRangeStart(range: string | null) {
  if (range === '7d' || range === '30d') {
    const days = range === '7d' ? 7 : 30;
    return new Date(Date.now() - (days - 1) * 24 * 60 * 60 * 1000);
  }
  return null;
}

// GET: List all inventory transactions
export async function GET(req: NextRequest) {
  const auth = await authorizeApi('admin');
  if ('response' in auth) return auth.response;

  const range = req.nextUrl.searchParams.get('range');
  const rangeStart = getRangeStart(range);
  const transactions = await prisma.inventoryTransaction.findMany({
    where: rangeStart ? { createdAt: { gte: rangeStart } } : undefined,
    include: { product: true },
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json(transactions);
}

// POST: Create a new inventory transaction
export async function POST(req: NextRequest) {
  const auth = await authorizeApi('admin');
  if ('response' in auth) return auth.response;

  const data = await req.json();
  const transaction = await prisma.inventoryTransaction.create({
    data: {
      productId: data.productId,
      change: data.change,
      reason: data.reason,
    },
  });
  // Optionally update product stock
  await prisma.product.update({
    where: { id: data.productId },
    data: { stock: { increment: data.change } },
  });
  return NextResponse.json(transaction, { status: 201 });
}
