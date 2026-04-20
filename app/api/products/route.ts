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

// GET: List all products
export async function GET(req: NextRequest) {
  const auth = await authorizeApi('admin', 'cashier');
  if ('response' in auth) return auth.response;

  const range = req.nextUrl.searchParams.get('range');
  const rangeStart = getRangeStart(range);
  const products = await prisma.product.findMany({
    where: rangeStart ? { createdAt: { gte: rangeStart } } : undefined,
    include: { category: true, supplier: true },
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json(products);
}

// POST: Create a new product
export async function POST(req: NextRequest) {
  const auth = await authorizeApi('admin');
  if ('response' in auth) return auth.response;

  const data = await req.json();
  const product = await prisma.product.create({
    data: {
      name: data.name,
      sku: data.sku,
      price: data.price,
      cost: data.cost,
      stock: data.stock ?? 0,
      categoryId: data.categoryId,
      supplierId: data.supplierId,
    },
  });
  return NextResponse.json(product, { status: 201 });
}