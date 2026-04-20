"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCurrentSession } from '@/app/components/use-current-session';

export default function SuppliersPage() {
  const [items, setItems] = useState<Array<{ id: number; name: string; contact?: string }>>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const { isAdmin } = useCurrentSession();

  useEffect(() => {
    fetch('/api/suppliers')
      .then(r => r.json())
      .then(d => setItems(d || []))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id: number) => {
    if (!confirm('Delete supplier?')) return;
    await fetch(`/api/suppliers/${id}`, { method: 'DELETE' });
    setItems(items.filter(i => i.id !== id));
  };

  return (
    <main className="p-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Suppliers</h1>
        {isAdmin && <button onClick={() => router.push('/suppliers/new')} className="bg-blue-600 text-white px-3 py-1 rounded">New</button>}
      </div>
      {loading ? (
        <div>Loading...</div>
      ) : (
        <div className="space-y-2">
          {items.map(s => (
            <div key={s.id} className="flex items-center justify-between bg-white p-3 rounded shadow">
              <div>
                <div className="font-medium">{s.name}</div>
                {s.contact && <div className="text-sm text-gray-600">{s.contact}</div>}
              </div>
              {isAdmin && (
                <div className="space-x-2">
                  <button onClick={() => router.push(`/suppliers/edit?id=${s.id}`)} className="text-sm text-blue-600">Edit</button>
                  <button onClick={() => handleDelete(s.id)} className="text-sm text-red-600">Delete</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </main>
  );
}

