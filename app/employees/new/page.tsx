"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

type Role = { id: number; name: string };
type Department = { id: number; name: string };

export default function NewEmployeePage() {
  const router = useRouter();
  const [range, setRange] = useState<'7d' | '30d' | 'all'>('7d');
  const [roles, setRoles] = useState<Role[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    roleId: '',
    departmentId: '',
    hireDate: '',
    isActive: true,
  });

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
      fetch('/api/roles').then(r => r.json()),
      fetch('/api/departments').then(r => r.json()),
    ]).then(([roleData, departmentData]) => {
      setRoles(roleData || []);
      setDepartments(departmentData || []);
    });
  }, []);

  const rangeQuery = `?range=${range}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      const res = await fetch('/api/employees', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          roleId: Number(form.roleId),
          departmentId: form.departmentId ? Number(form.departmentId) : undefined,
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Failed to create employee');
      }

      router.push(`/employees${rangeQuery}`);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Failed to create employee');
      setSaving(false);
    }
  };

  return (
    <main className="p-8 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">New Employee</h1>
      <form onSubmit={handleSubmit} className="space-y-4 bg-white p-6 rounded shadow">
        <div>
          <label className="block mb-1">Name</label>
          <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="border p-2 rounded w-full" required />
        </div>
        <div>
          <label className="block mb-1">Email</label>
          <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="border p-2 rounded w-full" required />
        </div>
        <div>
          <label className="block mb-1">Phone</label>
          <input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} className="border p-2 rounded w-full" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block mb-1">Role</label>
            <select value={form.roleId} onChange={e => setForm({ ...form, roleId: e.target.value })} className="border p-2 rounded w-full" required>
              <option value="">-- Select role --</option>
              {roles.map(role => <option key={role.id} value={String(role.id)}>{role.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block mb-1">Department</label>
            <select value={form.departmentId} onChange={e => setForm({ ...form, departmentId: e.target.value })} className="border p-2 rounded w-full">
              <option value="">-- Select department --</option>
              {departments.map(department => <option key={department.id} value={String(department.id)}>{department.name}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label className="block mb-1">Hire Date</label>
          <input type="date" value={form.hireDate} onChange={e => setForm({ ...form, hireDate: e.target.value })} className="border p-2 rounded w-full" />
        </div>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={form.isActive} onChange={e => setForm({ ...form, isActive: e.target.checked })} />
          <span>Active employee</span>
        </label>
        {error && <div className="text-red-600 text-sm">{error}</div>}
        <button className="bg-blue-600 text-white px-4 py-2 rounded" disabled={saving}>{saving ? 'Saving...' : 'Create Employee'}</button>
      </form>
    </main>
  );
}
