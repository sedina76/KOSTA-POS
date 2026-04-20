'use client';

import { useEffect, useState } from 'react';

type CurrentSession = {
  id: number;
  name: string;
  username: string;
  role: 'admin' | 'cashier';
};

export function useCurrentSession() {
  const [session, setSession] = useState<CurrentSession | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    fetch('/api/session')
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setSession(data?.session ?? null);
      })
      .catch(() => {
        if (!active) return;
        setSession(null);
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return {
    session,
    loading,
    isAdmin: session?.role === 'admin',
  };
}
