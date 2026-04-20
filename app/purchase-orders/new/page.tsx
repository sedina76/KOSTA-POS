"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

type Product = { id: number; name: string; cost: number; sku: string };
type Supplier = { id: number; name: string };
type PurchaseOrderLineForm = {
  productId: string;
  quantity: string;
  unitCost: string;
};

export default function NewPurchaseOrderPage() {
  const [range, setRange] = useState<'7d' | '30d' | 'all'>('7d');
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [supplierId, setSupplierId] = useState('');
  const [lines, setLines] = useState<PurchaseOrderLineForm[]>([
    { productId: '', quantity: '1', unitCost: '0' },
  ]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const rangeParam = new URLSearchParams(window.location.search).get('range');
    if (rangeParam === '30d' || rangeParam === 'all') {
      setRange(rangeParam);
    } else {
      setRange('7d');
    }
  }, []);

  useEffect(() => {
    Promise.all([
      fetch('/api/suppliers').then(r => r.json()),
      fetch('/api/products').then(r => r.json()),
    ]).then(([supplierData, productData]) => {
      setSuppliers(supplierData || []);
      setProducts(productData || []);
    });
  }, []);

  const rangeQuery = `?range=${range}`;

  const updateLine = (index: number, field: keyof PurchaseOrderLineForm, value: string) => {
    const next = [...lines];
    next[index] = { ...next[index], [field]: value };

    if (field === 'productId') {
      const product = products.find(p => String(p.id) === value);
      if (product) next[index].unitCost = String(product.cost ?? 0);
    }

    setLines(next);
  };

  const addLine = () => {
    setLines([...lines, { productId: '', quantity: '1', unitCost: '0' }]);
  };

  const removeLine = (index: number) => {
    if (lines.length === 1) return;
    setLines(lines.filter((_, i) => i !== index));
  };

  const computedTotal = lines.reduce((sum, line) => {
    const quantity = Number(line.quantity || 0);
    const unitCost = Number(line.unitCost || 0);
    return sum + quantity * unitCost;
  }, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        supplierId: supplierId ? parseInt(supplierId, 10) : undefined,
        status: 'pending',
        lines: lines.map(line => ({
          productId: line.productId ? parseInt(line.productId, 10) : undefined,
          quantity: parseInt(line.quantity, 10),
          unitCost: parseFloat(line.unitCost),
        })),
      };

      const res = await fetch('/api/purchase-orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Failed');
      }
      router.push(`/purchase-orders${rangeQuery}`);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Failed');
      setSaving(false);
    }
  };

  return (
    <main className="p-8 max-w-xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">New Purchase Order</h1>
      <form onSubmit={handleSubmit} className="space-y-4 bg-white p-6 rounded shadow">
        <div>
          <label className="block mb-1">Supplier</label>
          <select value={supplierId} onChange={e => setSupplierId(e.target.value)} className="border p-2 rounded w-full">
            <option value="">-- Select supplier --</option>
            {suppliers.map(s => <option key={s.id} value={String(s.id)}>{s.name}</option>)}
          </select>
        </div>
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block">Line Items</label>
            <button type="button" onClick={addLine} className="text-sm text-blue-600">+ Add line</button>
          </div>
          <div className="space-y-3">
            {lines.map((line, index) => (
              <div key={index} className="grid grid-cols-12 gap-2 items-end border rounded p-3">
                <div className="col-span-12 md:col-span-5">
                  <label className="block mb-1 text-sm">Product</label>
                  <select value={line.productId} onChange={e => updateLine(index, 'productId', e.target.value)} className="border p-2 rounded w-full">
                    <option value="">-- Select product --</option>
                    {products.map(product => (
                      <option key={product.id} value={String(product.id)}>{product.name} ({product.sku})</option>
                    ))}
                  </select>
                </div>
                <div className="col-span-6 md:col-span-2">
                  <label className="block mb-1 text-sm">Qty</label>
                  <input type="number" min="1" value={line.quantity} onChange={e => updateLine(index, 'quantity', e.target.value)} className="border p-2 rounded w-full" />
                </div>
                <div className="col-span-6 md:col-span-3">
                  <label className="block mb-1 text-sm">Unit Cost</label>
                  <input type="number" min="0" step="0.01" value={line.unitCost} onChange={e => updateLine(index, 'unitCost', e.target.value)} className="border p-2 rounded w-full" />
                </div>
                <div className="col-span-9 md:col-span-1 text-sm text-gray-700">
                  {(Number(line.quantity || 0) * Number(line.unitCost || 0)).toFixed(2)}
                </div>
                <div className="col-span-3 md:col-span-1 text-right">
                  <button type="button" onClick={() => removeLine(index)} className="text-sm text-red-600">Remove</button>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div>
          <label className="block mb-1">Computed Total</label>
          <input value={computedTotal.toFixed(2)} readOnly className="border p-2 rounded w-full bg-gray-50" />
        </div>
        {error && <div className="text-red-600 text-sm">{error}</div>}
        <button className="bg-blue-600 text-white px-4 py-2 rounded" disabled={saving}>{saving ? 'Saving...' : 'Create'}</button>
      </form>
    </main>
  );
}
