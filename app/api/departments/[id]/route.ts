import { NextRequest, NextResponse } from 'next/server';
import { authorizeApi } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await authorizeApi('admin', 'cashier');
  if ('response' in auth) return auth.response;

  try {
    const { id: idStr } = await params;
    const id = Number(idStr);
    const department = await prisma.department.findUnique({ where: { id } });

    if (!department) {
      return NextResponse.json({ error: 'Department not found' }, { status: 404 });
    }

    return NextResponse.json(department);
  } catch (error) {
    console.error('departments/[id] GET error:', error);
    return NextResponse.json({ error: 'Failed to load department' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await authorizeApi('admin');
  if ('response' in auth) return auth.response;

  try {
    const { id: idStr } = await params;
    const id = Number(idStr);
    const data = await req.json();
    const department = await prisma.department.update({
      where: { id },
      data: { name: data.name },
    });

    return NextResponse.json(department);
  } catch (error) {
    console.error('departments/[id] PUT error:', error);
    return NextResponse.json({ error: 'Failed to update department' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await authorizeApi('admin');
  if ('response' in auth) return auth.response;

  try {
    const { id: idStr } = await params;
    const id = Number(idStr);
    await prisma.department.delete({ where: { id } });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error('departments/[id] DELETE error:', error);
    return NextResponse.json({ error: 'Failed to delete department' }, { status: 500 });
  }
}
