"use client";

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCurrentSession } from '@/app/components/use-current-session';

type ProductRow = {
  id: number;
  name: string;
  sku: string;
  price: number;
  stock: number;
  category?: { name: string } | null;
  supplier?: { name: string } | null;
};

function ProductsPageContent() {
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAdmin } = useCurrentSession();

  const rangeParam = searchParams.get('range');
  const range = rangeParam === '30d' || rangeParam === 'all' ? rangeParam : '7d';
  const rangeLabel = range === '7d' ? 'Last 7 days' : range === '30d' ? 'Last 30 days' : 'All time';
  const rangeQuery = `?range=${range}`;

  useEffect(() => {
    fetch(`/api/products?range=${range}`)
      .then(res => res.json())
      .then(data => setProducts(data || []))
      .finally(() => setLoading(false));
  }, [range]);

  const handleDelete = async (id: number) => {
    if (!confirm('Delete product?')) return;
    const res = await fetch(`/api/products/${id}`, { method: 'DELETE' });
    if (!res.ok) return;
    setProducts(current => current.filter(product => product.id !== id));
  };

  return (
    <main className="p-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">Products</h1>
        {isAdmin && (
          <button onClick={() => router.push(`/products/new${rangeQuery}`)} className="bg-blue-600 text-white px-4 py-2 rounded">
            Add Product
          </button>
        )}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium text-gray-500">Range:</span>
        <button onClick={() => router.push('/products?range=7d')} className={`rounded-full px-3 py-1.5 text-sm ${range === '7d' ? 'bg-blue-600 text-white' : 'bg-white ring-1 ring-black/10'}`}>7 days</button>
        <button onClick={() => router.push('/products?range=30d')} className={`rounded-full px-3 py-1.5 text-sm ${range === '30d' ? 'bg-blue-600 text-white' : 'bg-white ring-1 ring-black/10'}`}>30 days</button>
        <button onClick={() => router.push('/products?range=all')} className={`rounded-full px-3 py-1.5 text-sm ${range === 'all' ? 'bg-blue-600 text-white' : 'bg-white ring-1 ring-black/10'}`}>All time</button>
        <span className="ml-1 text-sm text-gray-500">({rangeLabel})</span>
      </div>

      <div className="bg-white shadow rounded p-4 overflow-x-auto">
        {loading ? (
          <p>Loading...</p>
        ) : products.length === 0 ? (
          <p>No products found.</p>
        ) : (
          <table className="min-w-full text-sm">
            <thead>
              <tr>
                <th className="text-left p-2">Name</th>
                <th className="text-left p-2">SKU</th>
                <th className="text-left p-2">Category</th>
                <th className="text-left p-2">Supplier</th>
                <th className="text-right p-2">Price</th>
                <th className="text-right p-2">Stock</th>
                {isAdmin && <th className="text-right p-2">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {products.map(product => (
                <tr key={product.id} className="border-t">
                  <td className="p-2">{product.name}</td>
                  <td className="p-2">{product.sku}</td>
                  <td className="p-2">{product.category?.name || '-'}</td>
                  <td className="p-2">{product.supplier?.name || '-'}</td>
                  <td className="p-2 text-right">{product.price.toFixed(2)}</td>
                  <td className="p-2 text-right">{product.stock}</td>
                  {isAdmin && (
                    <td className="p-2 text-right space-x-2">
                      <button onClick={() => router.push(`/products/edit?id=${product.id}&range=${range}`)} className="text-blue-600">
                        Edit
                      </button>
                      <button onClick={() => handleDelete(product.id)} className="text-red-600">
                        Delete
                      </button>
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

export default function ProductsPage() {
  return (
    <Suspense fallback={<main className="p-8 max-w-5xl mx-auto">Loading...</main>}>
      <ProductsPageContent />
    </Suspense>
  );
}