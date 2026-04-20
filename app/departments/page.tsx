"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCurrentSession } from '@/app/components/use-current-session';

type DepartmentRow = { id: number; name: string };

export default function DepartmentsPage() {
  const router = useRouter();
  const [departments, setDepartments] = useState<DepartmentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const { isAdmin } = useCurrentSession();

  useEffect(() => {
    fetch('/api/departments')
      .then(r => r.json())
      .then(data => setDepartments(data || []))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id: number) => {
    if (!confirm('Delete department?')) return;
    const res = await fetch(`/api/departments/${id}`, { method: 'DELETE' });
    if (!res.ok) return;
    setDepartments(current => current.filter(department => department.id !== id));
  };

  return (
    <main className="p-8 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">Departments</h1>
        {isAdmin && <button onClick={() => router.push('/departments/new')} className="bg-blue-600 text-white px-4 py-2 rounded">Add Department</button>}
      </div>
      <div className="bg-white shadow rounded p-4">
        {loading ? (
          <p>Loading...</p>
        ) : departments.length === 0 ? (
          <p>No departments found.</p>
        ) : (
          <div className="space-y-2">
            {departments.map(department => (
              <div key={department.id} className="flex items-center justify-between border rounded p-3">
                <div>{department.name}</div>
                {isAdmin && (
                  <div className="space-x-2">
                    <button onClick={() => router.push(`/departments/edit?id=${department.id}`)} className="text-blue-600">Edit</button>
                    <button onClick={() => handleDelete(department.id)} className="text-red-600">Delete</button>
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
