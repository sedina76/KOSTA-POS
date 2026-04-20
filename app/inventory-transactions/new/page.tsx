"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function NewInventoryTransactionPage() {
  const [products, setProducts] = useState<Array<{ id: number; name: string }>>([]);
  const [productId, setProductId] = useState('');
  const [change, setChange] = useState('0');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const router = useRouter();

  useEffect(() => {
    fetch('/api/products').then(r => r.json()).then(d => setProducts(d || []));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/inventory-transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: productId ? parseInt(productId, 10) : undefined, change: parseInt(change, 10), reason }),
      });
      if (!res.ok) throw new Error('Failed');
      router.push('/inventory-transactions');
    } catch (err) {
      console.error(err);
      setSaving(false);
    }
  };

  return (
    <main className="p-8 max-w-xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">New Inventory Transaction</h1>
      <form onSubmit={handleSubmit} className="space-y-4 bg-white p-6 rounded shadow">
        <div>
          <label className="block mb-1">Product</label>
          <select value={productId} onChange={e => setProductId(e.target.value)} className="border p-2 rounded w-full">
            <option value="">-- Select product --</option>
            {products.map(p => <option key={p.id} value={String(p.id)}>{p.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block mb-1">Change (use negative to decrease)</label>
          <input value={change} onChange={e => setChange(e.target.value)} type="number" className="border p-2 rounded w-full" />
        </div>
        <div>
          <label className="block mb-1">Reason</label>
          <input value={reason} onChange={e => setReason(e.target.value)} className="border p-2 rounded w-full" />
        </div>
        <button className="bg-blue-600 text-white px-4 py-2 rounded" disabled={saving}>{saving ? 'Saving...' : 'Create'}</button>
      </form>
    </main>
  );
}
