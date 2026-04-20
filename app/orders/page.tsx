import Link from 'next/link';
import { requireSession } from '@/lib/auth';
import { formatReceiptNumber, parseStoredOrderItems } from '@/lib/orders';
import { formatCurrency } from '@/lib/money';
import { prisma } from '@/lib/prisma';

type OrdersRange = '1d' | '7d' | 'all';

function formatDate(date: Date) {
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

function RangeLink({ href, label, active }: { href: string; label: string; active: boolean }) {
  return (
    <Link
      href={href}
      className={`rounded-full px-3 py-1.5 text-sm font-medium ${active ? 'bg-blue-600 text-white' : 'bg-white text-gray-700 ring-1 ring-black/10 hover:bg-gray-50'}`}
    >
      {label}
    </Link>
  );
}

export default async function OrdersHistoryPage({
  searchParams,
}: {
  searchParams?: Promise<{ range?: string }> | { range?: string };
}) {
  await requireSession();

  const resolvedSearchParams = await Promise.resolve(searchParams ?? {});
  const requestedRange = resolvedSearchParams?.range;
  const range: OrdersRange = requestedRange === '7d' || requestedRange === 'all' ? requestedRange : '1d';

  const now = new Date();
  const start =
    range === 'all'
      ? null
      : new Date(now.getTime() - (range === '1d' ? 0 : 6) * 24 * 60 * 60 * 1000);

  if (start) {
    start.setHours(0, 0, 0, 0);
  }

  const orders = await prisma.order.findMany({
    where: start ? { createdAt: { gte: start } } : undefined,
    orderBy: { createdAt: 'desc' },
    take: 100,
  });

  return (
    <main className="min-h-screen bg-gray-50 p-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-600">Sales</p>
            <h1 className="mt-2 text-3xl font-bold text-gray-900">Order History</h1>
            <p className="mt-2 text-gray-600">Reopen recent sales and print customer receipts.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-gray-500">Range:</span>
            <RangeLink href="/orders?range=1d" label="Today" active={range === '1d'} />
            <RangeLink href="/orders?range=7d" label="7 days" active={range === '7d'} />
            <RangeLink href="/orders?range=all" label="All time" active={range === 'all'} />
          </div>
        </div>

        <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5">
          {orders.length === 0 ? (
            <div className="p-6 text-sm text-gray-500">No orders found for the selected range.</div>
          ) : (
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left font-medium text-gray-500">Receipt</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-500">Placed</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-500">Payment</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-500">Items</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-500">Total</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-500">Receipt</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => {
                  const parsed = parseStoredOrderItems(order.items);
                  const itemCount = parsed.items.reduce((sum, item) => sum + item.quantity, 0);
                  const receiptNumber = formatReceiptNumber(order.id, order.createdAt);
                  const statusLabel = parsed.status === 'void' ? 'VOID' : parsed.status === 'refunded' ? 'REFUNDED' : 'COMPLETED';
                  const statusClass =
                    parsed.status === 'void'
                      ? 'bg-orange-50 text-orange-700 border-orange-200'
                      : parsed.status === 'refunded'
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200';

                  return (
                    <tr key={order.id} className="border-t border-gray-100">
                      <td className="px-4 py-3">
                        <div className="font-medium text-gray-900">{receiptNumber}</div>
                        <div className="text-xs text-gray-500">Order #{order.id}</div>
                        <div className={`mt-1 inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] ${statusClass}`}>
                          {statusLabel}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{formatDate(order.createdAt)}</td>
                      <td className="px-4 py-3 text-gray-600">
                        <div>{parsed.method || 'N/A'}</div>
                        {parsed.operator?.username && <div className="text-xs text-gray-500">OP: {parsed.operator.username}</div>}
                        {parsed.statusMeta?.note && <div className="text-xs text-gray-500">Note: {parsed.statusMeta.note}</div>}
                      </td>
                      <td className="px-4 py-3 text-gray-600">{itemCount} item(s)</td>
                      <td className="px-4 py-3 text-right font-medium text-gray-900">{formatCurrency(order.total)}</td>
                      <td className="px-4 py-3 text-right">
                        <Link href={`/orders/${order.id}`} className="text-sm font-medium text-blue-600 hover:text-blue-700">
                          View Receipt
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </main>
  );
}
