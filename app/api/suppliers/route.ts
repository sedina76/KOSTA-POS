import { NextRequest, NextResponse } from 'next/server';
import { authorizeApi } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// GET: List all suppliers
export async function GET() {
  const auth = await authorizeApi('admin');
  if ('response' in auth) return auth.response;

  const suppliers = await prisma.supplier.findMany({
    orderBy: { name: 'asc' },
  });
  return NextResponse.json(suppliers);
}

// POST: Create a new supplier
export async function POST(req: NextRequest) {
  const auth = await authorizeApi('admin');
  if ('response' in auth) return auth.response;

  const data = await req.json();
  const supplier = await prisma.supplier.create({
    data: {
      name: data.name,
      contact: data.contact,
    },
  });
  return NextResponse.json(supplier, { status: 201 });
}
