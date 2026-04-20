import { notFound } from 'next/navigation';
import ReceiptBarcode from '@/app/components/receipt-barcode';
import ReceiptActions from '@/app/components/receipt-actions';
import ReceiptMarkerActions from '@/app/components/receipt-marker-actions';
import { requireSession } from '@/lib/auth';
import { formatReceiptNumber, parseStoredOrderItems } from '@/lib/orders';
import { formatCurrency, fromCents, toCents } from '@/lib/money';
import { prisma } from '@/lib/prisma';
import { STORE_DETAILS } from '@/lib/store';

function formatDate(date: Date) {
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export default async function OrderReceiptPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireSession();

  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id: Number(id) },
  });

  if (!order) {
    notFound();
  }

  const parsed = parseStoredOrderItems(order.items);
  const subtotal = fromCents(
    parsed.items.reduce((sum, item) => {
      const unitCents = toCents(item.price);
      const lineCents = typeof item.lineTotal === 'number' ? toCents(item.lineTotal) : unitCents * item.quantity;
      return sum + lineCents;
    }, 0),
  );
  const receiptNumber = formatReceiptNumber(order.id, order.createdAt);
  const statusLabel = parsed.status === 'void' ? 'VOID' : parsed.status === 'refunded' ? 'REFUNDED' : 'COMPLETED';
  const statusClass =
    parsed.status === 'void'
      ? 'bg-orange-50 text-orange-700 border-orange-200'
      : parsed.status === 'refunded'
        ? 'bg-rose-50 text-rose-700 border-rose-200'
        : 'bg-emerald-50 text-emerald-700 border-emerald-200';

  return (
    <main className="min-h-screen bg-gray-50 p-8 print:bg-white print:p-0">
      <div className="receipt-print-shell mx-auto max-w-3xl space-y-6 print:max-w-none print:space-y-0">
        <div className="flex items-start justify-between gap-4 print:hidden">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-600">Receipt</p>
            <h1 className="mt-2 text-3xl font-bold text-gray-900">{receiptNumber}</h1>
            <p className="mt-2 text-gray-600">Reprint or review the complete sale details.</p>
            <div className={`mt-3 inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold tracking-[0.16em] uppercase ${statusClass}`}>
              {statusLabel}
            </div>
          </div>
          <div className="space-y-2">
            <ReceiptActions />
            <ReceiptMarkerActions
              orderId={order.id}
              status={parsed.status || 'completed'}
              canVoid={session.role === 'admin' || session.role === 'cashier'}
              canRefund={session.role === 'admin'}
            />
          </div>
        </div>

        <section className="receipt-slip rounded-2xl bg-white p-8 shadow-sm ring-1 ring-black/5 print:rounded-none print:shadow-none print:ring-0">
          <div className="border-b border-dashed border-gray-200 pb-6 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gray-900 text-xs font-bold uppercase tracking-[0.25em] text-white print:bg-black">KPS</div>
            <div className="mt-4 text-2xl font-bold text-gray-900">{STORE_DETAILS.name}</div>
            <div className="mt-1 text-sm font-medium text-gray-600">{STORE_DETAILS.branch}</div>
            <div className="mt-3 space-y-1 text-xs text-gray-500">
              {STORE_DETAILS.addressLines.map((line) => (
                <div key={line}>{line}</div>
              ))}
              <div>{STORE_DETAILS.phone}</div>
              <div>{STORE_DETAILS.email}</div>
              <div>{STORE_DETAILS.taxId}</div>
            </div>
            <div className="mt-4 inline-flex rounded-full border border-dashed border-gray-300 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-gray-700">
              {receiptNumber}
            </div>
            <div className={`mt-3 inline-flex rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] ${statusClass}`}>
              {statusLabel}
            </div>
            <div className="mt-2 text-sm text-gray-500">Customer Receipt</div>
          </div>

          <div className="py-5">
            <ReceiptBarcode value={receiptNumber} />
          </div>

          <div className="grid gap-4 border-b border-dashed border-gray-200 py-6 sm:grid-cols-4">
            <div>
              <div className="text-xs uppercase tracking-wide text-gray-400">Order</div>
              <div className="mt-1 font-medium text-gray-900">#{order.id}</div>
            </div>
            <div>
              <div className="text-xs uppercase tracking-wide text-gray-400">Date</div>
              <div className="mt-1 font-medium text-gray-900">{formatDate(order.createdAt)}</div>
            </div>
            <div>
              <div className="text-xs uppercase tracking-wide text-gray-400">Payment</div>
              <div className="mt-1 font-medium text-gray-900">{parsed.method || 'N/A'}</div>
            </div>
            <div>
              <div className="text-xs uppercase tracking-wide text-gray-400">Operator</div>
              <div className="mt-1 font-medium text-gray-900">{parsed.operator?.name || 'Unknown'}</div>
              {parsed.operator?.username && <div className="text-xs text-gray-500">ID: {parsed.operator.username}</div>}
            </div>
          </div>

          <div className="py-6">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500">
                  <th className="pb-3 font-medium">Item</th>
                  <th className="pb-3 text-right font-medium">Qty</th>
                  <th className="pb-3 text-right font-medium">Price</th>
                  <th className="pb-3 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody>
                {parsed.items.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-4 text-sm text-gray-500">No line items were stored for this order.</td>
                  </tr>
                ) : (
                  parsed.items.map((item, index) => (
                    <tr key={`${item.name}-${index}`} className="border-t border-gray-100">
                      <td className="py-3 text-gray-900">{item.name}</td>
                      <td className="py-3 text-right text-gray-600">{item.quantity}</td>
                      <td className="py-3 text-right text-gray-600">{formatCurrency(item.price)}</td>
                      <td className="py-3 text-right font-medium text-gray-900">{formatCurrency(item.lineTotal ?? item.price * item.quantity)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="border-t border-dashed border-gray-200 pt-6">
            <div className="ml-auto max-w-sm space-y-2 text-sm">
              <div className="flex items-center justify-between text-gray-600">
                <span>Subtotal</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex items-center justify-between text-gray-600">
                <span>Payment</span>
                <span>{parsed.method || 'N/A'}</span>
              </div>
              {parsed.statusMeta?.at && (
                <div className="flex items-center justify-between text-gray-600">
                  <span>Status At</span>
                  <span>{formatDate(new Date(parsed.statusMeta.at))}</span>
                </div>
              )}
              {parsed.statusMeta?.by?.name && (
                <div className="flex items-center justify-between text-gray-600">
                  <span>Status By</span>
                  <span>{parsed.statusMeta.by.name}</span>
                </div>
              )}
              {parsed.statusMeta?.note && (
                <div className="rounded-lg border border-gray-200 bg-gray-50 p-2 text-xs text-gray-700">
                  <span className="font-semibold">Reason:</span> {parsed.statusMeta.note}
                </div>
              )}
              <div className="flex items-center justify-between text-lg font-semibold text-gray-900">
                <span>Total</span>
                <span>{formatCurrency(order.total)}</span>
              </div>
            </div>
            <div className="mt-6 border-t border-dashed border-gray-200 pt-4 text-center">
              <p className="text-[11px] uppercase tracking-[0.25em] text-gray-400">Served by KOSTA POS</p>
              <p className="mt-2 text-xs text-gray-500">{STORE_DETAILS.footer}</p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
