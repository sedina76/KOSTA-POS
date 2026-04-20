"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function NewCategoryPage() {
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [range, setRange] = useState<'7d' | '30d' | 'all'>('7d');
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

  const rangeQuery = `?range=${range}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      if (!res.ok) throw new Error('Failed');
      router.push(`/categories${rangeQuery}`);
    } catch (err) {
      console.error(err);
      setSaving(false);
    }
  };

  return (
    <main className="p-8 max-w-xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">New Category</h1>
      <form onSubmit={handleSubmit} className="space-y-4 bg-white p-6 rounded shadow">
        <div>
          <label className="block mb-1">Name</label>
          <input value={name} onChange={e => setName(e.target.value)} className="border p-2 rounded w-full" required />
        </div>
        <button className="bg-blue-600 text-white px-4 py-2 rounded" disabled={saving}>{saving ? 'Saving...' : 'Create'}</button>
      </form>
    </main>
  );
}
