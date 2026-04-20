"use client";

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCurrentSession } from '@/app/components/use-current-session';

type PurchaseOrderRow = {
  id: number;
  total: number;
  status: string;
  supplier?: { name: string } | null;
  lines?: Array<{ id: number }>;
};

function PurchaseOrdersPageContent() {
  const [items, setItems] = useState<PurchaseOrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAdmin } = useCurrentSession();

  const rangeParam = searchParams.get('range');
  const range = rangeParam === '30d' || rangeParam === 'all' ? rangeParam : '7d';
  const rangeLabel = range === '7d' ? 'Last 7 days' : range === '30d' ? 'Last 30 days' : 'All time';
  const rangeQuery = `?range=${range}`;

  useEffect(() => {
    fetch(`/api/purchase-orders?range=${range}`)
      .then(r => r.json())
      .then(d => setItems(d || []))
      .finally(() => setLoading(false));
  }, [range]);

  const handleDelete = async (id: number) => {
    if (!confirm('Delete purchase order?')) return;
    await fetch(`/api/purchase-orders/${id}`, { method: 'DELETE' });
    setItems(items.filter(i => i.id !== id));
  };

  return (
    <main className="p-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Purchase Orders</h1>
        {isAdmin && <button onClick={() => router.push(`/purchase-orders/new${rangeQuery}`)} className="bg-blue-600 text-white px-3 py-1 rounded">New</button>}
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium text-gray-500">Range:</span>
        <button onClick={() => router.push('/purchase-orders?range=7d')} className={`rounded-full px-3 py-1.5 text-sm ${range === '7d' ? 'bg-blue-600 text-white' : 'bg-white ring-1 ring-black/10'}`}>7 days</button>
        <button onClick={() => router.push('/purchase-orders?range=30d')} className={`rounded-full px-3 py-1.5 text-sm ${range === '30d' ? 'bg-blue-600 text-white' : 'bg-white ring-1 ring-black/10'}`}>30 days</button>
        <button onClick={() => router.push('/purchase-orders?range=all')} className={`rounded-full px-3 py-1.5 text-sm ${range === 'all' ? 'bg-blue-600 text-white' : 'bg-white ring-1 ring-black/10'}`}>All time</button>
        <span className="ml-1 text-sm text-gray-500">({rangeLabel})</span>
      </div>
      {loading ? (
        <div>Loading...</div>
      ) : (
        <div className="space-y-2">
          {items.map(po => (
            <div key={po.id} className="flex items-center justify-between bg-white p-3 rounded shadow">
              <div>
                <div className="font-medium">PO #{po.id} — {po.supplier?.name || 'Unknown'}</div>
                <div className="text-sm text-gray-600">Total: {po.total} • Status: {po.status} • {po.lines?.length || 0} line(s)</div>
              </div>
              <div className="space-x-2">
                <button onClick={() => router.push(`/purchase-orders/${po.id}${rangeQuery}`)} className="text-sm text-blue-600">View</button>
                {isAdmin && <button onClick={() => handleDelete(po.id)} className="text-sm text-red-600">Delete</button>}
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}

export default function PurchaseOrdersPage() {
  return (
    <Suspense fallback={<main className="p-8">Loading...</main>}>
      <PurchaseOrdersPageContent />
    </Suspense>
  );
}
