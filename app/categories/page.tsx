"use client";

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCurrentSession } from '@/app/components/use-current-session';

function CategoriesPageContent() {
  const [items, setItems] = useState<Array<{ id: number; name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAdmin } = useCurrentSession();

  const rangeParam = searchParams.get('range');
  const range = rangeParam === '30d' || rangeParam === 'all' ? rangeParam : '7d';
  const rangeLabel = range === '7d' ? 'Last 7 days' : range === '30d' ? 'Last 30 days' : 'All time';
  const rangeQuery = `?range=${range}`;

  useEffect(() => {
    fetch(`/api/categories?range=${range}`)
      .then(r => r.json())
      .then(d => setItems(d || []))
      .finally(() => setLoading(false));
  }, [range]);

  const handleDelete = async (id: number) => {
    if (!confirm('Delete category?')) return;
    await fetch(`/api/categories/${id}`, { method: 'DELETE' });
    setItems(items.filter(i => i.id !== id));
  };

  return (
    <main className="p-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Categories</h1>
        {isAdmin && <button onClick={() => router.push(`/categories/new${rangeQuery}`)} className="bg-blue-600 text-white px-3 py-1 rounded">New</button>}
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium text-gray-500">Range:</span>
        <button onClick={() => router.push('/categories?range=7d')} className={`rounded-full px-3 py-1.5 text-sm ${range === '7d' ? 'bg-blue-600 text-white' : 'bg-white ring-1 ring-black/10'}`}>7 days</button>
        <button onClick={() => router.push('/categories?range=30d')} className={`rounded-full px-3 py-1.5 text-sm ${range === '30d' ? 'bg-blue-600 text-white' : 'bg-white ring-1 ring-black/10'}`}>30 days</button>
        <button onClick={() => router.push('/categories?range=all')} className={`rounded-full px-3 py-1.5 text-sm ${range === 'all' ? 'bg-blue-600 text-white' : 'bg-white ring-1 ring-black/10'}`}>All time</button>
        <span className="ml-1 text-sm text-gray-500">({rangeLabel})</span>
      </div>
      {loading ? (
        <div>Loading...</div>
      ) : (
        <div className="space-y-2">
          {items.map(c => (
            <div key={c.id} className="flex items-center justify-between bg-white p-3 rounded shadow">
              <div>{c.name}</div>
              {isAdmin && (
                <div className="space-x-2">
                  <button onClick={() => router.push(`/categories/edit?id=${c.id}&range=${range}`)} className="text-sm text-blue-600">Edit</button>
                  <button onClick={() => handleDelete(c.id)} className="text-sm text-red-600">Delete</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </main>
  );
}

export default function CategoriesPage() {
  return (
    <Suspense fallback={<main className="p-8">Loading...</main>}>
      <CategoriesPageContent />
    </Suspense>
  );
}