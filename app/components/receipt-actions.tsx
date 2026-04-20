'use client';

import { useRouter } from 'next/navigation';

export default function ReceiptActions({ backHref = '/orders' }: { backHref?: string }) {
  const router = useRouter();

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={() => window.print()}
        className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
      >
        Print Receipt
      </button>
      <button
        type="button"
        onClick={() => router.push(backHref)}
        className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
      >
        Back to History
      </button>
    </div>
  );
}
