import { NextRequest, NextResponse } from 'next/server';
import { authorizeApi } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// GET: List all departments
export async function GET() {
  const auth = await authorizeApi('admin', 'cashier');
  if ('response' in auth) return auth.response;

  const departments = await prisma.department.findMany({
    orderBy: { name: 'asc' },
  });
  return NextResponse.json(departments);
}

// POST: Create a new department
export async function POST(req: NextRequest) {
  const auth = await authorizeApi('admin');
  if ('response' in auth) return auth.response;

  const data = await req.json();
  const department = await prisma.department.create({
    data: {
      name: data.name,
    },
  });
  return NextResponse.json(department, { status: 201 });
}
