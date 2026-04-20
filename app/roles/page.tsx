"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCurrentSession } from '@/app/components/use-current-session';

type RoleRow = { id: number; name: string };

export default function RolesPage() {
  const router = useRouter();
  const [roles, setRoles] = useState<RoleRow[]>([]);
  const [loading, setLoading] = useState(true);
  const { isAdmin } = useCurrentSession();

  useEffect(() => {
    fetch('/api/roles')
      .then(r => r.json())
      .then(data => setRoles(data || []))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id: number) => {
    if (!confirm('Delete role?')) return;
    const res = await fetch(`/api/roles/${id}`, { method: 'DELETE' });
    if (!res.ok) return;
    setRoles(current => current.filter(role => role.id !== id));
  };

  return (
    <main className="p-8 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">Roles</h1>
        {isAdmin && <button onClick={() => router.push('/roles/new')} className="bg-blue-600 text-white px-4 py-2 rounded">Add Role</button>}
      </div>
      <div className="bg-white shadow rounded p-4">
        {loading ? (
          <p>Loading...</p>
        ) : roles.length === 0 ? (
          <p>No roles found.</p>
        ) : (
          <div className="space-y-2">
            {roles.map(role => (
              <div key={role.id} className="flex items-center justify-between border rounded p-3">
                <div>{role.name}</div>
                {isAdmin && (
                  <div className="space-x-2">
                    <button onClick={() => router.push(`/roles/edit?id=${role.id}`)} className="text-blue-600">Edit</button>
                    <button onClick={() => handleDelete(role.id)} className="text-red-600">Delete</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
