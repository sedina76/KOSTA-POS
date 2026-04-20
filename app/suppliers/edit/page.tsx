"use client";

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

function EditSupplierPageContent() {
  const router = useRouter();
  const params = useSearchParams();
  const id = params.get('id');
  const rangeParam = params.get('range');
  const range = rangeParam === '30d' || rangeParam === 'all' ? rangeParam : '7d';
  const rangeQuery = `?range=${range}`;
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/suppliers/${id}`).then(r => r.json()).then(d => {
      setName(d.name || '');
      setContact(d.contact || '');
      setLoading(false);
    });
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/suppliers/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, contact }),
      });
      if (!res.ok) throw new Error('Failed');
      router.push(`/suppliers${rangeQuery}`);
    } catch (err) {
      console.error(err);
      setSaving(false);
    }
  };

  if (loading) return <main className="p-8">Loading...</main>;

  return (
    <main className="p-8 max-w-xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Edit Supplier</h1>
      <form onSubmit={handleSubmit} className="space-y-4 bg-white p-6 rounded shadow">
        <div>
          <label className="block mb-1">Name</label>
          <input value={name} onChange={e => setName(e.target.value)} className="border p-2 rounded w-full" required />
        </div>
        <div>
          <label className="block mb-1">Contact</label>
          <input value={contact} onChange={e => setContact(e.target.value)} className="border p-2 rounded w-full" />
        </div>
        <button className="bg-blue-600 text-white px-4 py-2 rounded" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
      </form>
    </main>
  );
}

export default function EditSupplierPage() {
  return (
    <Suspense fallback={<main className="p-8">Loading...</main>}>
      <EditSupplierPageContent />
    </Suspense>
  );
}
