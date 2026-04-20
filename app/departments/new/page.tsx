"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function NewDepartmentPage() {
  const router = useRouter();
  const [range, setRange] = useState<'7d' | '30d' | 'all'>('7d');
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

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
    setError('');

    try {
      const res = await fetch('/api/departments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Failed to create department');
      }

      router.push(`/departments${rangeQuery}`);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Failed to create department');
      setSaving(false);
    }
  };

  return (
    <main className="p-8 max-w-xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">New Department</h1>
      <form onSubmit={handleSubmit} className="space-y-4 bg-white p-6 rounded shadow">
        <div>
          <label className="block mb-1">Name</label>
          <input value={name} onChange={e => setName(e.target.value)} className="border p-2 rounded w-full" required />
        </div>
        {error && <div className="text-red-600 text-sm">{error}</div>}
        <button className="bg-blue-600 text-white px-4 py-2 rounded" disabled={saving}>{saving ? 'Saving...' : 'Create Department'}</button>
      </form>
    </main>
  );
}
