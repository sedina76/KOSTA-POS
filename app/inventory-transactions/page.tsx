"use client";

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCurrentSession } from '@/app/components/use-current-session';

type InventoryTransactionRow = {
  id: number;
  productId: number;
  change: number;
  reason: string;
  product?: { name: string } | null;
};

function InventoryTransactionsPageContent() {
  const [items, setItems] = useState<InventoryTransactionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAdmin } = useCurrentSession();

  const rangeParam = searchParams.get('range');
  const range = rangeParam === '30d' || rangeParam === 'all' ? rangeParam : '7d';
  const rangeLabel = range === '7d' ? 'Last 7 days' : range === '30d' ? 'Last 30 days' : 'All time';
  const rangeQuery = `?range=${range}`;

  useEffect(() => {
    fetch(`/api/inventory-transactions?range=${range}`)
      .then(r => r.json())
      .then(d => setItems(d || []))
      .finally(() => setLoading(false));
  }, [range]);

  const handleDelete = async (id: number) => {
    if (!confirm('Delete transaction?')) return;
    await fetch(`/api/inventory-transactions/${id}`, { method: 'DELETE' });
    setItems(items.filter(i => i.id !== id));
  };

  return (
    <main className="p-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Inventory Transactions</h1>
        {isAdmin && <button onClick={() => router.push(`/inventory-transactions/new${rangeQuery}`)} className="bg-blue-600 text-white px-3 py-1 rounded">New</button>}
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium text-gray-500">Range:</span>
        <button onClick={() => router.push('/inventory-transactions?range=7d')} className={`rounded-full px-3 py-1.5 text-sm ${range === '7d' ? 'bg-blue-600 text-white' : 'bg-white ring-1 ring-black/10'}`}>7 days</button>
        <button onClick={() => router.push('/inventory-transactions?range=30d')} className={`rounded-full px-3 py-1.5 text-sm ${range === '30d' ? 'bg-blue-600 text-white' : 'bg-white ring-1 ring-black/10'}`}>30 days</button>
        <button onClick={() => router.push('/inventory-transactions?range=all')} className={`rounded-full px-3 py-1.5 text-sm ${range === 'all' ? 'bg-blue-600 text-white' : 'bg-white ring-1 ring-black/10'}`}>All time</button>
        <span className="ml-1 text-sm text-gray-500">({rangeLabel})</span>
      </div>
      {loading ? (
        <div>Loading...</div>
      ) : (
        <div className="space-y-2">
          {items.map(tx => (
            <div key={tx.id} className="flex items-center justify-between bg-white p-3 rounded shadow">
              <div>
                <div className="font-medium">{tx.product?.name || 'Product #' + tx.productId}</div>
                <div className="text-sm text-gray-600">Change: {tx.change} • {tx.reason}</div>
              </div>
              <div className="space-x-2">
                <button onClick={() => router.push(`/inventory-transactions/${tx.id}${rangeQuery}`)} className="text-sm text-blue-600">View</button>
                {isAdmin && <button onClick={() => handleDelete(tx.id)} className="text-sm text-red-600">Delete</button>}
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}

export default function InventoryTransactionsPage() {
  return (
    <Suspense fallback={<main className="p-8">Loading...</main>}>
      <InventoryTransactionsPageContent />
    </Suspense>
  );
}
