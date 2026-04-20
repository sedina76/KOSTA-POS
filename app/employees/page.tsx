"use client";

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCurrentSession } from '@/app/components/use-current-session';

type EmployeeRow = {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  isActive: boolean;
  role?: { name: string } | null;
  department?: { name: string } | null;
};

function EmployeesPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [employees, setEmployees] = useState<EmployeeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const { isAdmin } = useCurrentSession();

  const rangeParam = searchParams.get('range');
  const range = rangeParam === '30d' || rangeParam === 'all' ? rangeParam : '7d';
  const rangeLabel = range === '7d' ? 'Last 7 days' : range === '30d' ? 'Last 30 days' : 'All time';
  const rangeQuery = `?range=${range}`;

  useEffect(() => {
    fetch(`/api/employees?range=${range}`)
      .then(r => r.json())
      .then(data => setEmployees(data || []))
      .finally(() => setLoading(false));
  }, [range]);

  const handleDelete = async (id: number) => {
    if (!confirm('Delete employee?')) return;
    const res = await fetch(`/api/employees/${id}`, { method: 'DELETE' });
    if (!res.ok) return;
    setEmployees(current => current.filter(employee => employee.id !== id));
  };

  return (
    <main className="p-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">Employees</h1>
        {isAdmin && <button onClick={() => router.push(`/employees/new${rangeQuery}`)} className="bg-blue-600 text-white px-4 py-2 rounded">Add Employee</button>}
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium text-gray-500">Range:</span>
        <button onClick={() => router.push('/employees?range=7d')} className={`rounded-full px-3 py-1.5 text-sm ${range === '7d' ? 'bg-blue-600 text-white' : 'bg-white ring-1 ring-black/10'}`}>7 days</button>
        <button onClick={() => router.push('/employees?range=30d')} className={`rounded-full px-3 py-1.5 text-sm ${range === '30d' ? 'bg-blue-600 text-white' : 'bg-white ring-1 ring-black/10'}`}>30 days</button>
        <button onClick={() => router.push('/employees?range=all')} className={`rounded-full px-3 py-1.5 text-sm ${range === 'all' ? 'bg-blue-600 text-white' : 'bg-white ring-1 ring-black/10'}`}>All time</button>
        <span className="ml-1 text-sm text-gray-500">({rangeLabel})</span>
      </div>
      <div className="bg-white shadow rounded p-4 overflow-x-auto">
        {loading ? (
          <p>Loading...</p>
        ) : employees.length === 0 ? (
          <p>No employees found.</p>
        ) : (
          <table className="min-w-full text-sm">
            <thead>
              <tr>
                <th className="text-left p-2">Name</th>
                <th className="text-left p-2">Email</th>
                <th className="text-left p-2">Phone</th>
                <th className="text-left p-2">Role</th>
                <th className="text-left p-2">Department</th>
                <th className="text-left p-2">Status</th>
                {isAdmin && <th className="text-right p-2">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {employees.map(employee => (
                <tr key={employee.id} className="border-t">
                  <td className="p-2">{employee.name}</td>
                  <td className="p-2">{employee.email}</td>
                  <td className="p-2">{employee.phone || '-'}</td>
                  <td className="p-2">{employee.role?.name || '-'}</td>
                  <td className="p-2">{employee.department?.name || '-'}</td>
                  <td className="p-2">{employee.isActive ? 'Active' : 'Inactive'}</td>
                  {isAdmin && (
                    <td className="p-2 text-right space-x-2">
                      <button onClick={() => router.push(`/employees/edit?id=${employee.id}&range=${range}`)} className="text-blue-600">Edit</button>
                      <button onClick={() => handleDelete(employee.id)} className="text-red-600">Delete</button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </main>
  );
}

export default function EmployeesPage() {
  return (
    <Suspense fallback={<main className="p-8 max-w-5xl mx-auto">Loading...</main>}>
      <EmployeesPageContent />
    </Suspense>
  );
}
