import { NextRequest, NextResponse } from 'next/server';
import { authorizeApi } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// GET: List all roles
export async function GET() {
  const auth = await authorizeApi('admin', 'cashier');
  if ('response' in auth) return auth.response;

  const roles = await prisma.role.findMany({
    orderBy: { name: 'asc' },
  });
  return NextResponse.json(roles);
}

// POST: Create a new role
export async function POST(req: NextRequest) {
  const auth = await authorizeApi('admin');
  if ('response' in auth) return auth.response;

  const data = await req.json();
  const role = await prisma.role.create({
    data: {
      name: data.name,
    },
  });
  return NextResponse.json(role, { status: 201 });
}
