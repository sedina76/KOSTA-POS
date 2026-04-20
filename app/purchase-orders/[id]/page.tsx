"use client";

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useCurrentSession } from '@/app/components/use-current-session';

type PurchaseOrder = {
  id: number;
  total: number;
  status: string;
  createdAt: string;
  supplier?: { id: number; name: string; contact?: string | null };
  lines: Array<{
    id: number;
    quantity: number;
    unitCost: number;
    lineTotal: number;
    product?: { id: number; name: string; sku: string };
  }>;
};

export default function PurchaseOrderDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [purchaseOrder, setPurchaseOrder] = useState<PurchaseOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [receiving, setReceiving] = useState(false);
  const [message, setMessage] = useState('');
  const [range, setRange] = useState<'7d' | '30d' | 'all'>('7d');
  const { isAdmin } = useCurrentSession();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const rangeParam = new URLSearchParams(window.location.search).get('range');
    if (rangeParam === '30d' || rangeParam === 'all') {
      setRange(rangeParam);
    } else {
      setRange('7d');
    }
  }, []);

  const rangeQuery = `?range=${range}`;

  useEffect(() => {
    if (!params?.id) return;
    fetch(`/api/purchase-orders/${params.id}`)
      .then(r => r.json())
      .then(data => setPurchaseOrder(data))
      .finally(() => setLoading(false));
  }, [params?.id]);

  const handleReceive = async () => {
    if (!params?.id || !purchaseOrder || purchaseOrder.status === 'received') return;
    setReceiving(true);
    setMessage('');

    try {
      const res = await fetch(`/api/purchase-orders/${params.id}/receive`, {
        method: 'POST',
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(data?.error || 'Failed to receive purchase order');
      }

      setPurchaseOrder(data);
      setMessage('Purchase order received and stock updated.');
    } catch (error) {
      console.error(error);
      setMessage(error instanceof Error ? error.message : 'Failed to receive purchase order');
    } finally {
      setReceiving(false);
    }
  };

  if (loading) return <main className="p-8">Loading...</main>;
  if (!purchaseOrder) return <main className="p-8">Purchase order not found.</main>;

  return (
    <main className="p-8 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Purchase Order #{purchaseOrder.id}</h1>
          <p className="text-gray-600">{purchaseOrder.supplier?.name || 'Unknown Supplier'} • {purchaseOrder.status}</p>
        </div>
        <div className="flex items-center gap-3">
          {isAdmin && purchaseOrder.status !== 'received' && (
            <button
              onClick={handleReceive}
              disabled={receiving}
              className="bg-green-600 text-white px-4 py-2 rounded disabled:opacity-60"
            >
              {receiving ? 'Receiving...' : 'Receive Stock'}
            </button>
          )}
          <button onClick={() => router.push(`/purchase-orders${rangeQuery}`)} className="text-blue-600">Back</button>
        </div>
      </div>

      {message && (
        <div className={`rounded p-3 text-sm ${message.includes('updated') ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
          {message}
        </div>
      )}

      <div className="bg-white rounded shadow p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <div className="text-sm text-gray-500">Supplier</div>
          <div className="font-medium">{purchaseOrder.supplier?.name || 'Unknown'}</div>
          {purchaseOrder.supplier?.contact && <div className="text-sm text-gray-600">{purchaseOrder.supplier.contact}</div>}
        </div>
        <div>
          <div className="text-sm text-gray-500">Status</div>
          <div className="font-medium capitalize">{purchaseOrder.status}</div>
        </div>
        <div>
          <div className="text-sm text-gray-500">Total</div>
          <div className="font-medium">{purchaseOrder.total.toFixed(2)}</div>
        </div>
      </div>

      <div className="bg-white rounded shadow overflow-hidden">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left p-3">Product</th>
              <th className="text-left p-3">SKU</th>
              <th className="text-right p-3">Qty</th>
              <th className="text-right p-3">Unit Cost</th>
              <th className="text-right p-3">Line Total</th>
            </tr>
          </thead>
          <tbody>
            {purchaseOrder.lines.map(line => (
              <tr key={line.id} className="border-t">
                <td className="p-3">{line.product?.name || `Product #${line.id}`}</td>
                <td className="p-3">{line.product?.sku || '-'}</td>
                <td className="p-3 text-right">{line.quantity}</td>
                <td className="p-3 text-right">{line.unitCost.toFixed(2)}</td>
                <td className="p-3 text-right">{line.lineTotal.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
