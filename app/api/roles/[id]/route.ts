import { NextRequest, NextResponse } from 'next/server';
import { authorizeApi } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await authorizeApi('admin', 'cashier');
  if ('response' in auth) return auth.response;

  try {
    const { id: idStr } = await params;
    const id = Number(idStr);
    const role = await prisma.role.findUnique({ where: { id } });

    if (!role) {
      return NextResponse.json({ error: 'Role not found' }, { status: 404 });
    }

    return NextResponse.json(role);
  } catch (error) {
    console.error('roles/[id] GET error:', error);
    return NextResponse.json({ error: 'Failed to load role' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await authorizeApi('admin');
  if ('response' in auth) return auth.response;

  try {
    const { id: idStr } = await params;
    const id = Number(idStr);
    const data = await req.json();
    const role = await prisma.role.update({
      where: { id },
      data: { name: data.name },
    });

    return NextResponse.json(role);
  } catch (error) {
    console.error('roles/[id] PUT error:', error);
    return NextResponse.json({ error: 'Failed to update role' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await authorizeApi('admin');
  if ('response' in auth) return auth.response;

  try {
    const { id: idStr } = await params;
    const id = Number(idStr);
    await prisma.role.delete({ where: { id } });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error('roles/[id] DELETE error:', error);
    return NextResponse.json({ error: 'Failed to delete role' }, { status: 500 });
  }
}
