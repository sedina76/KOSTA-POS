import { PrismaClient } from "@prisma/client";
import { authorizeApi } from '@/lib/auth';

const prisma = new PrismaClient();

export async function GET() {
  const auth = await authorizeApi('admin', 'cashier');
  if ('response' in auth) return auth.response;

  try {
    const items = await prisma.menuItem.findMany({
      where: { available: true },
      include: { category: true },
      orderBy: { createdAt: "desc" },
    });

    return Response.json(items, { status: 200 });
  } catch (error) {
    console.error("GET /api/items failed:", error);
    return Response.json({ error: String(error) }, { status: 500 });
  }
}