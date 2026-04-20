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

// GET: List all employees
export async function GET(req: NextRequest) {
  const auth = await authorizeApi('admin');
  if ('response' in auth) return auth.response;

  const range = req.nextUrl.searchParams.get('range');
  const rangeStart = getRangeStart(range);
  const employees = await prisma.employee.findMany({
    where: rangeStart ? { createdAt: { gte: rangeStart } } : undefined,
    include: { role: true, department: true },
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json(employees);
}

// POST: Create a new employee
export async function POST(req: NextRequest) {
  const auth = await authorizeApi('admin');
  if ('response' in auth) return auth.response;

  const data = await req.json();
  const employee = await prisma.employee.create({
    data: {
      name: data.name,
      email: data.email,
      phone: data.phone,
      roleId: data.roleId,
      departmentId: data.departmentId,
      hireDate: data.hireDate ? new Date(data.hireDate) : undefined,
      isActive: data.isActive ?? true,
    },
  });
  return NextResponse.json(employee, { status: 201 });
}
