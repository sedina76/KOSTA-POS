"use client";

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

function EditProductPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get('id');
  const rangeParam = searchParams.get('range');
  const range = rangeParam === '30d' || rangeParam === 'all' ? rangeParam : '7d';
  const rangeQuery = `?range=${range}`;
  const [form, setForm] = useState({
    name: '',
    sku: '',
    price: '',
    cost: '',
    stock: '',
    categoryId: '',
    supplierId: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [categories, setCategories] = useState<Array<{ id: number; name: string }>>([]);
  const [suppliers, setSuppliers] = useState<Array<{ id: number; name: string }>>([]);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/products/${id}`)
      .then(res => res.json())
      .then(data => {
        setForm({
          name: data.name || '',
          sku: data.sku || '',
          price: data.price?.toString() || '',
          cost: data.cost?.toString() || '',
          stock: data.stock?.toString() || '',
          categoryId: data.categoryId?.toString() || '',
          supplierId: data.supplierId?.toString() || '',
        });
        setLoading(false);
      });
  }, [id]);

  useEffect(() => {
    Promise.all([
      fetch('/api/categories').then(r => r.json()),
      fetch('/api/suppliers').then(r => r.json()),
    ])
      .then(([cats, sups]) => {
        setCategories(cats || []);
        setSuppliers(sups || []);
      })
      .catch(() => {});
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await fetch(`/api/products/${id}`, {
        method: 'PUT',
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
      if (!res.ok) throw new Error('Failed to update product');
      router.push(`/products${rangeQuery}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <main className="p-8">Loading...</main>;

  return (
    <main className="p-8 max-w-xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Edit Product</h1>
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
        <button type="submit" disabled={saving} className="bg-blue-600 text-white px-4 py-2 rounded">
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </main>
  );
}

export default function EditProductPage() {
  return (
    <Suspense fallback={<main className="p-8">Loading...</main>}>
      <EditProductPageContent />
    </Suspense>
  );
}
