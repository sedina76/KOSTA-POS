import Link from 'next/link';
import { redirect } from 'next/navigation';
import CashierPos from '@/app/components/cashier-pos';
import { requireSession } from '@/lib/auth';
import { formatCurrency, fromCents, toCents } from '@/lib/money';
import { prisma } from '@/lib/prisma';

function CashierCard({ title, value, hint }: { title: string; value: string; hint: string }) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
      <p className="text-sm font-medium text-gray-500">{title}</p>
      <div className="mt-2 text-3xl font-bold text-gray-900">{value}</div>
      <p className="mt-2 text-sm text-gray-500">{hint}</p>
    </div>
  );
}

export default async function HomePage() {
  const session = await requireSession();

  if (session.role === 'admin') {
    redirect('/dashboard');
  }

  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date();
  end.setHours(23, 59, 59, 999);

  const [menuItems, todayOrders, categoryCount] = await Promise.all([
    prisma.menuItem.findMany({
      where: { available: true },
      include: { category: true },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.order.findMany({
      where: {
        createdAt: {
          gte: start,
          lte: end,
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),
    prisma.category.count(),
  ]);

  const menuItemCount = menuItems.length;
  const todayRevenue = fromCents(todayOrders.reduce((sum, order) => sum + toCents(order.total), 0));

  return (
    <main className="min-h-screen bg-gray-50 p-8">
      <div className="mx-auto max-w-5xl space-y-8">
        <section>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-600">Cashier Workspace</p>
          <h1 className="mt-2 text-4xl font-bold text-gray-900">Welcome back, {session.name}</h1>
          <p className="mt-2 max-w-2xl text-gray-600">
            Your account is configured for cashier operations. Admin management screens are hidden, and backend access is limited to POS-safe actions.
          </p>
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          <CashierCard title="Available Menu Items" value={String(menuItemCount)} hint="Items currently available for checkout." />
          <CashierCard title="Today&apos;s Orders" value={String(todayOrders.length)} hint="Orders recorded since the start of today." />
          <CashierCard title="Today&apos;s Revenue" value={formatCurrency(todayRevenue)} hint={`${categoryCount} menu or product categories configured.`} />
        </section>

        <CashierPos items={menuItems} />

        <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">Recent Orders</h2>
            <Link href="/orders" className="text-sm font-medium text-blue-600 hover:text-blue-700">View full history</Link>
          </div>

          <div className="mt-4 overflow-hidden rounded-xl border border-gray-100">
            {todayOrders.length === 0 ? (
              <div className="p-4 text-sm text-gray-500">No orders have been recorded yet today.</div>
            ) : (
              <table className="min-w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium text-gray-500">Order</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-500">Placed</th>
                    <th className="px-4 py-3 text-right font-medium text-gray-500">Total</th>
                    <th className="px-4 py-3 text-right font-medium text-gray-500">Receipt</th>
                  </tr>
                </thead>
                <tbody>
                  {todayOrders.map((order) => (
                    <tr key={order.id} className="border-t border-gray-100">
                      <td className="px-4 py-3 font-medium text-gray-900">#{order.id}</td>
                      <td className="px-4 py-3 text-gray-600">
                        {new Intl.DateTimeFormat('en', {
                          hour: 'numeric',
                          minute: '2-digit',
                        }).format(order.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-right text-gray-900">{formatCurrency(order.total)}</td>
                      <td className="px-4 py-3 text-right">
                        <Link href={`/orders/${order.id}`} className="text-sm font-medium text-blue-600 hover:text-blue-700">
                          View Receipt
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}