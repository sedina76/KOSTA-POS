'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    try {
      setLoading(true);
      setError('');

      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Login failed');
        return;
      }

      const nextPath = typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search).get('next')
        : null;
      const safeNext = nextPath && nextPath.startsWith('/') && !nextPath.startsWith('//') ? nextPath : null;

      router.push(safeNext || (data.role === 'admin' ? '/dashboard' : '/'));
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#f3f4f6' }}>
      <div style={{ width: 360, background: '#fff', padding: 24, borderRadius: 16, boxShadow: '0 8px 24px rgba(0,0,0,0.08)' }}>
        <h1 style={{ marginTop: 0 }}>Kosta Login</h1>

        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="Username"
          style={{ width: '100%', padding: 12, marginBottom: 12, borderRadius: 10, border: '1px solid #d1d5db' }}
        />

        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          style={{ width: '100%', padding: 12, marginBottom: 12, borderRadius: 10, border: '1px solid #d1d5db' }}
        />

        <button
          onClick={handleLogin}
          disabled={loading}
          style={{ width: '100%', padding: 14, border: 'none', borderRadius: 10, background: '#111827', color: '#fff', fontWeight: 700 }}
        >
          {loading ? 'Signing in...' : 'Login'}
        </button>

        {error && (
          <p style={{ marginTop: 12, color: '#dc2626', fontSize: 14 }}>
            {error}
          </p>
        )}

        <p style={{ marginTop: 14, color: '#6b7280', fontSize: 14 }}>
          Admin: admin / 1234<br />
          Cashier: cashier / 1234
        </p>
      </div>
    </div>
  );
}
