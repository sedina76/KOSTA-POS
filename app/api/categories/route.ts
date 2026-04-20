import { prisma } from "@/lib/prisma";
import { authorizeApi } from '@/lib/auth';

function getRangeStart(range: string | null) {
  if (range === '7d' || range === '30d') {
    const days = range === '7d' ? 7 : 30;
    return new Date(Date.now() - (days - 1) * 24 * 60 * 60 * 1000);
  }
  return null;
}

export async function GET(request: Request) {
  const auth = await authorizeApi('admin', 'cashier');
  if ('response' in auth) return auth.response;

  const url = new URL(request.url);
  const range = url.searchParams.get('range');
  const rangeStart = getRangeStart(range);
  const categories = await prisma.category.findMany({
    where: rangeStart ? { createdAt: { gte: rangeStart } } : undefined,
    orderBy: { id: "desc" },
  });

  return Response.json(categories);
}

export async function POST(request: Request) {
  const auth = await authorizeApi('admin');
  if ('response' in auth) return auth.response;

  try {
    const body = await request.json();
    const name = String(body.name || "").trim();

    if (!name) {
      return Response.json({ error: "Category name is required" }, { status: 400 });
    }

    const category = await prisma.category.create({
      data: { name },
    });

    return Response.json(category, { status: 201 });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Failed to create category" }, { status: 500 });
  }
}
