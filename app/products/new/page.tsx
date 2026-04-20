"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function NewProductPage() {
  const router = useRouter();
  const [range, setRange] = useState<'7d' | '30d' | 'all'>('7d');
  const [form, setForm] = useState({
    name: '',
    sku: '',
    price: '',
    cost: '',
    stock: '',
    categoryId: '',
    supplierId: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [categories, setCategories] = useState<Array<{ id: number; name: string }>>([]);
  const [suppliers, setSuppliers] = useState<Array<{ id: number; name: string }>>([]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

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
      fetch('/api/categories').then(r => r.json()),
      fetch('/api/suppliers').then(r => r.json()),
    ])
      .then(([cats, sups]) => {
        setCategories(cats || []);
        setSuppliers(sups || []);
      })
      .catch(() => {
        // ignore, form can still be used by id
      });
  }, []);

  const rangeQuery = `?range=${range}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          price: parseFloat(form.price),
          cost: parseFloat(form.cost),
          stock: parseInt(form.stock, 10),
          categoryId: form.categoryId ? parseInt(form.categoryId, 10) : undefined,
          supplierId: form.supplierId ? parseInt(form.supplierId, 10) : undefined,
        }),
      });
      if (!res.ok) throw new Error('Failed to create product');
      router.push(`/products${rangeQuery}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="p-8 max-w-xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Add Product</h1>
      <form onSubmit={handleSubmit} className="space-y-4 bg-white shadow rounded p-6">
        <div>
          <label className="block mb-1">Name</label>
          <input name="name" value={form.name} onChange={handleChange} required className="border p-2 rounded w-full" />
        </div>
        <div>
          <label className="block mb-1">SKU</label>
          <input name="sku" value={form.sku} onChange={handleChange} required className="border p-2 rounded w-full" />
        </div>
        <div>
          <label className="block mb-1">Price</label>
          <input name="price" value={form.price} onChange={handleChange} required type="number" step="0.01" className="border p-2 rounded w-full" />
        </div>
        <div>
          <label className="block mb-1">Cost</label>
          <input name="cost" value={form.cost} onChange={handleChange} required type="number" step="0.01" className="border p-2 rounded w-full" />
        </div>
        <div>
          <label className="block mb-1">Stock</label>
          <input name="stock" value={form.stock} onChange={handleChange} required type="number" className="border p-2 rounded w-full" />
        </div>
        <div>
          <label className="block mb-1">Category</label>
          <select name="categoryId" value={form.categoryId} onChange={handleChange} className="border p-2 rounded w-full">
            <option value="">-- Select category --</option>
            {categories.map(cat => (
              <option key={cat.id} value={String(cat.id)}>{cat.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block mb-1">Supplier</label>
          <select name="supplierId" value={form.supplierId} onChange={handleChange} className="border p-2 rounded w-full">
            <option value="">-- Select supplier --</option>
            {suppliers.map(s => (
              <option key={s.id} value={String(s.id)}>{s.name}</option>
            ))}
          </select>
        </div>
        {error && <div className="text-red-600">{error}</div>}
        <button type="submit" disabled={loading} className="bg-blue-600 text-white px-4 py-2 rounded">
          {loading ? 'Saving...' : 'Save Product'}
        </button>
      </form>
    </main>
  );
}
