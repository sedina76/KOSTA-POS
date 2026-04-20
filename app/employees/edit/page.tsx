"use client";

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

type Role = { id: number; name: string };
type Department = { id: number; name: string };

function EditEmployeePageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get('id');
  const rangeParam = searchParams.get('range');
  const range = rangeParam === '30d' || rangeParam === 'all' ? rangeParam : '7d';
  const rangeQuery = `?range=${range}`;
  const [roles, setRoles] = useState<Role[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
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
    Promise.all([
      fetch('/api/roles').then(r => r.json()),
      fetch('/api/departments').then(r => r.json()),
    ]).then(([roleData, departmentData]) => {
      setRoles(roleData || []);
      setDepartments(departmentData || []);
    });
  }, []);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/employees/${id}`)
      .then(r => r.json())
      .then(data => {
        setForm({
          name: data.name || '',
          email: data.email || '',
          phone: data.phone || '',
          roleId: data.roleId ? String(data.roleId) : '',
          departmentId: data.departmentId ? String(data.departmentId) : '',
          hireDate: data.hireDate ? String(data.hireDate).slice(0, 10) : '',
          isActive: data.isActive ?? true,
        });
      })
      .finally(() => setLoading(false));
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    setError('');

    try {
      const res = await fetch(`/api/employees/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          roleId: Number(form.roleId),
          departmentId: form.departmentId ? Number(form.departmentId) : undefined,
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Failed to update employee');
      }

      router.push(`/employees${rangeQuery}`);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Failed to update employee');
      setSaving(false);
    }
  };

  if (loading) return <main className="p-8">Loading...</main>;

  return (
    <main className="p-8 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Edit Employee</h1>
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
        <button className="bg-blue-600 text-white px-4 py-2 rounded" disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button>
      </form>
    </main>
  );
}

export default function EditEmployeePage() {
  return (
    <Suspense fallback={<main className="p-8">Loading...</main>}>
      <EditEmployeePageContent />
    </Suspense>
  );
}
