import { PrismaClient } from "@prisma/client";
import { authorizeApi } from '@/lib/auth';
import { fromCents, toCents } from '@/lib/money';

const prisma = new PrismaClient();

export async function GET() {
  const auth = await authorizeApi('admin', 'cashier');
  if ('response' in auth) return auth.response;

  try {
    const start = new Date();
    start.setHours(0, 0, 0, 0); // start of today

    const end = new Date();
    end.setHours(23, 59, 59, 999); // end of today

    const orders = await prisma.order.findMany({
      where: {
        createdAt: {
          gte: start,
          lte: end,
        },
      },
    });

    const totalRevenue = fromCents(
      orders.reduce((sum, order) => sum + toCents(order.total), 0)
    );

    return Response.json({
      totalOrders: orders.length,
      totalRevenue,
    });
  } catch (error) {
    console.error("Summary error:", error);
    return Response.json(
      { error: "Failed to fetch summary" },
      { status: 500 }
    );
  }
}