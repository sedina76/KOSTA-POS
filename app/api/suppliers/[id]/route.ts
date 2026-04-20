import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';
import { authorizeApi } from '@/lib/auth';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await authorizeApi('admin');
  if ('response' in auth) return auth.response;

  try {
    const { id: idStr } = await params;
    const id = Number(idStr);
    const supplier = await prisma.supplier.findUnique({ where: { id } });
    if (!supplier) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json(supplier);
  } catch (err) {
    console.error('suppliers/[id] GET error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await authorizeApi('admin');
  if ('response' in auth) return auth.response;

  try {
    const { id: idStr } = await params;
    const id = Number(idStr);
    const body = await request.json();
    const name = String(body.name || '').trim();
    const contact = body.contact || null;
    if (!name) return Response.json({ error: 'Name required' }, { status: 400 });
    const updated = await prisma.supplier.update({ where: { id }, data: { name, contact } });
    return NextResponse.json(updated);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await authorizeApi('admin');
  if ('response' in auth) return auth.response;

  try {
    const { id: idStr } = await params;
    const id = Number(idStr);
    await prisma.supplier.delete({ where: { id } });
    return NextResponse.json(null, { status: 204 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
