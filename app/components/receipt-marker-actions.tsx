'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

type ReceiptStatus = 'completed' | 'void' | 'refunded';

export default function ReceiptMarkerActions({
  orderId,
  status,
  canVoid,
  canRefund,
}: {
  orderId: number;
  status: ReceiptStatus;
  canVoid: boolean;
  canRefund: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState<'void' | 'refund' | null>(null);
  const [error, setError] = useState('');

  const markStatus = async (type: 'void' | 'refund') => {
    if (loading) return;

    const reasonPrompt = type === 'void' ? 'Enter void reason:' : 'Enter refund reason:';
    const note = window.prompt(reasonPrompt, '');
    if (note === null) return;
    if (!note.trim()) {
      setError(type === 'void' ? 'Void reason is required' : 'Refund reason is required');
      return;
    }

    setLoading(type);
    setError('');

    try {
      const res = await fetch(`/api/orders/${orderId}/${type}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ note: note.trim() }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `Failed to mark order as ${type}`);
      }

      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to mark order as ${type}`);
    } finally {
      setLoading(null);
    }
  };

  if (status !== 'completed') {
    return error ? <p className="text-xs text-red-600">{error}</p> : null;
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {canVoid && (
          <button
            type="button"
            onClick={() => markStatus('void')}
            disabled={loading !== null}
            className="rounded-xl border border-orange-300 bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-700 transition hover:bg-orange-100 disabled:opacity-60"
          >
            {loading === 'void' ? 'Voiding...' : 'Mark Void'}
          </button>
        )}
        {canRefund && (
          <button
            type="button"
            onClick={() => markStatus('refund')}
            disabled={loading !== null}
            className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
          >
            {loading === 'refund' ? 'Refunding...' : 'Mark Refunded'}
          </button>
        )}
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
