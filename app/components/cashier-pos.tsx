'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { formatCurrency, fromCents, toCents } from '@/lib/money';

type MenuCategory = {
  id: number;
  name: string;
};

type MenuItem = {
  id: number;
  name: string;
  price: number;
  available: boolean;
  category?: MenuCategory | null;
};

type CartItem = {
  id: number;
  name: string;
  price: number;
  quantity: number;
};

export default function CashierPos({ items }: { items: MenuItem[] }) {
  const router = useRouter();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<number | 'all'>('all');
  const [paymentMethod, setPaymentMethod] = useState('EVC');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  const categories = useMemo(() => {
    const map = new Map<number, string>();
    for (const item of items) {
      if (item.category) {
        map.set(item.category.id, item.category.name);
      }
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [items]);

  const filteredItems = useMemo(() => {
    if (categoryFilter === 'all') return items;
    return items.filter((item) => item.category?.id === categoryFilter);
  }, [categoryFilter, items]);

  const totalCents = useMemo(
    () => cart.reduce((sum, item) => sum + toCents(item.price) * item.quantity, 0),
    [cart],
  );
  const total = fromCents(totalCents);

  const addToCart = (item: MenuItem) => {
    setMessage('');
    setCart((current) => {
      const existing = current.find((entry) => entry.id === item.id);
      if (existing) {
        return current.map((entry) =>
          entry.id === item.id ? { ...entry, quantity: entry.quantity + 1 } : entry,
        );
      }

      return [...current, { id: item.id, name: item.name, price: item.price, quantity: 1 }];
    });
  };

  const updateQuantity = (id: number, nextQuantity: number) => {
    setCart((current) => {
      if (nextQuantity <= 0) {
        return current.filter((entry) => entry.id !== id);
      }

      return current.map((entry) =>
        entry.id === id ? { ...entry, quantity: nextQuantity } : entry,
      );
    });
  };

  const clearCart = () => {
    setCart([]);
    setMessage('');
  };

  const handleCheckout = async () => {
    if (cart.length === 0 || submitting) return;

    setSubmitting(true);
    setMessage('');

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: cart.map((item) => ({
            id: item.id,
            name: item.name,
            price: item.price,
            quantity: item.quantity,
            lineTotal: item.price * item.quantity,
          })),
          total,
          method: paymentMethod,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error || 'Failed to complete order');
      }

      setCart([]);
      router.push(`/orders/${data.id}`);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Failed to complete order');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="grid gap-6 xl:grid-cols-[1.4fr_0.9fr]">
      <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">POS Terminal</h2>
            <p className="mt-1 text-sm text-gray-500">Select items, build a cart, and complete checkout.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`rounded-full px-3 py-1.5 text-sm font-medium ${categoryFilter === 'all' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700'}`}
            >
              All
            </button>
            {categories.map((category) => (
              <button
                key={category.id}
                type="button"
                onClick={() => setCategoryFilter(category.id)}
                className={`rounded-full px-3 py-1.5 text-sm font-medium ${categoryFilter === category.id ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700'}`}
              >
                {category.name}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filteredItems.length === 0 ? (
            <div className="sm:col-span-2 xl:col-span-3 rounded-xl border border-dashed border-gray-200 p-6 text-sm text-gray-500">
              No menu items are available yet.
            </div>
          ) : (
            filteredItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => addToCart(item)}
                className="rounded-2xl border border-gray-100 p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow"
              >
                <div className="text-base font-semibold text-gray-900">{item.name}</div>
                <div className="mt-1 text-sm text-gray-500">{item.category?.name || 'Uncategorized'}</div>
                <div className="mt-4 text-lg font-bold text-blue-600">{formatCurrency(item.price)}</div>
              </button>
            ))
          )}
        </div>
      </div>

      <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Current Cart</h2>
            <p className="mt-1 text-sm text-gray-500">Review quantities before checkout.</p>
          </div>
          <button type="button" onClick={clearCart} className="text-sm font-medium text-gray-500 hover:text-gray-700">
            Clear
          </button>
        </div>

        <div className="mt-6 space-y-3">
          {cart.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-200 p-6 text-sm text-gray-500">
              Your cart is empty.
            </div>
          ) : (
            cart.map((item) => (
              <div key={item.id} className="rounded-xl border border-gray-100 p-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-medium text-gray-900">{item.name}</div>
                    <div className="text-sm text-gray-500">{formatCurrency(item.price)} each</div>
                  </div>
                  <div className="text-right font-semibold text-gray-900">{formatCurrency(item.price * item.quantity)}</div>
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <button type="button" onClick={() => updateQuantity(item.id, item.quantity - 1)} className="h-8 w-8 rounded-lg bg-gray-100 text-gray-700">-</button>
                  <div className="min-w-10 text-center text-sm font-medium text-gray-900">{item.quantity}</div>
                  <button type="button" onClick={() => updateQuantity(item.id, item.quantity + 1)} className="h-8 w-8 rounded-lg bg-gray-100 text-gray-700">+</button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="mt-6 space-y-4 border-t border-gray-100 pt-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Payment Method</label>
            <select
              value={paymentMethod}
              onChange={(event) => setPaymentMethod(event.target.value)}
              className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
            >
              <option value="EVC">EVC</option>
              <option value="Cash">Cash</option>
              <option value="Card">Card</option>
            </select>
          </div>

          <div className="flex items-center justify-between text-lg font-semibold text-gray-900">
            <span>Total</span>
            <span>{formatCurrency(total)}</span>
          </div>

          <button
            type="button"
            onClick={handleCheckout}
            disabled={cart.length === 0 || submitting}
            className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Processing...' : 'Complete Sale'}
          </button>

          {message && (
            <div className={`rounded-xl p-3 text-sm ${message.includes('successfully') ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
              {message}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
