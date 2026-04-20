import { NextRequest, NextResponse } from 'next/server';
import { authorizeApi } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// GET: Get a single product by ID
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await authorizeApi('admin', 'cashier');
  if ('response' in auth) return auth.response;

  const { id } = await params;
  const product = await prisma.product.findUnique({
    where: { id: Number(id) },
    include: { category: true, supplier: true },
  });
  if (!product) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(product);
}

// PUT: Update a product by ID
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await authorizeApi('admin');
  if ('response' in auth) return auth.response;

  const { id } = await params;
  const data = await req.json();
  const product = await prisma.product.update({
    where: { id: Number(id) },
    data: {
      name: data.name,
      sku: data.sku,
      price: data.price,
      cost: data.cost,
      stock: data.stock,
      categoryId: data.categoryId,
      supplierId: data.supplierId,
    },
  });
  return NextResponse.json(product);
}

// DELETE: Delete a product by ID
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await authorizeApi('admin');
  if ('response' in auth) return auth.response;

  const { id } = await params;
  await prisma.product.delete({ where: { id: Number(id) } });
  return NextResponse.json({ success: true });
}
