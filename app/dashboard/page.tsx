import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

type DashboardRange = '7d' | '30d' | 'all';

function StatCard({ title, value, hint, accent }: { title: string; value: string; hint: string; accent: string }) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
      <div className="mb-3 flex items-center gap-3">
        <div className={`h-3 w-3 rounded-full ${accent}`} />
        <p className="text-sm font-medium text-gray-500">{title}</p>
      </div>
      <div className="text-3xl font-bold text-gray-900">{value}</div>
      <p className="mt-2 text-sm text-gray-500">{hint}</p>
    </div>
  );
}

function QuickLink({ href, title, description }: { href: string; title: string; description: string }) {
  return (
    <Link href={href} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5 transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="text-lg font-semibold text-gray-900">{title}</div>
      <p className="mt-2 text-sm text-gray-500">{description}</p>
    </Link>
  );
}

function ActivityPanel({
  title,
  href,
  hrefLabel,
  emptyText,
  children,
}: {
  title: string;
  href: string;
  hrefLabel: string;
  emptyText: string;
  children: React.ReactNode;
}) {
  const hasContent = Array.isArray(children) ? children.length > 0 : Boolean(children);

  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
        <Link href={href} className="text-sm font-medium text-blue-600 hover:text-blue-700">{hrefLabel}</Link>
      </div>
      <div className="space-y-3">
        {hasContent ? children : <p className="text-sm text-gray-500">{emptyText}</p>}
      </div>
    </section>
  );
}

function ChartPanel({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
        <p className="mt-1 text-sm text-gray-500">{subtitle}</p>
      </div>
      {children}
    </section>
  );
}

function DonutChart({ pending, received }: { pending: number; received: number }) {
  const total = pending + received;
  const circumference = 2 * Math.PI * 42;
  const pendingRatio = total === 0 ? 0 : pending / total;
  const pendingOffset = circumference * (1 - pendingRatio);

  return (
    <div className="flex items-center gap-6">
      <div className="relative h-32 w-32">
        <svg viewBox="0 0 100 100" className="h-32 w-32 -rotate-90">
          <circle cx="50" cy="50" r="42" fill="none" stroke="#e5e7eb" strokeWidth="12" />
          <circle
            cx="50"
            cy="50"
            r="42"
            fill="none"
            stroke="#f97316"
            strokeWidth="12"
            strokeDasharray={circumference}
            strokeDashoffset={pendingOffset}
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <div className="text-2xl font-bold text-gray-900">{total}</div>
          <div className="text-xs text-gray-500">total POs</div>
        </div>
      </div>
      <div className="space-y-3 text-sm">
        <div className="flex items-center gap-3">
          <span className="h-3 w-3 rounded-full bg-orange-500" />
          <span className="text-gray-600">Pending</span>
          <span className="font-semibold text-gray-900">{pending}</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="h-3 w-3 rounded-full bg-gray-200" />
          <span className="text-gray-600">Received</span>
          <span className="font-semibold text-gray-900">{received}</span>
        </div>
      </div>
    </div>
  );
}

function RangeChip({
  href,
  label,
  active,
}: {
  href: string;
  label: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={`rounded-full px-3 py-1.5 text-sm font-medium transition ${
        active
          ? 'bg-blue-600 text-white'
          : 'bg-white text-gray-700 ring-1 ring-black/10 hover:bg-gray-50'
      }`}
    >
      {label}
    </Link>
  );
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams?: Promise<{ range?: string }> | { range?: string };
}) {
  const session = await requireSession();
  if (session.role !== 'admin') {
    redirect('/');
  }

  const resolvedSearchParams = await Promise.resolve(searchParams ?? {});
  const requestedRange = resolvedSearchParams?.range;
  const range: DashboardRange = requestedRange === '30d' || requestedRange === 'all' ? requestedRange : '7d';

  const now = new Date();
  const rangeDays = range === '7d' ? 7 : range === '30d' ? 30 : null;
  const rangeStart =
    rangeDays === null
      ? null
      : new Date(now.getTime() - (rangeDays - 1) * 24 * 60 * 60 * 1000);
  const rangeLabel = range === '7d' ? 'Last 7 days' : range === '30d' ? 'Last 30 days' : 'All time';
  const rangeQuery = `?range=${range}`;

  const timeFilter = rangeStart ? { createdAt: { gte: rangeStart } } : {};

  const [
    employeeCount,
    activeEmployeeCount,
    roleCount,
    departmentCount,
    productCount,
    supplierCount,
    categoryCount,
    lowStockCount,
    pendingPurchaseOrders,
    receivedPurchaseOrders,
    inventoryTransactionCount,
    stockAggregate,
    lowStockProducts,
    inventoryMovementSeries,
    recentEmployees,
    recentTransactions,
    recentPurchaseOrders,
  ] = await Promise.all([
    prisma.employee.count(),
    prisma.employee.count({ where: { isActive: true } }),
    prisma.role.count(),
    prisma.department.count(),
    prisma.product.count(),
    prisma.supplier.count(),
    prisma.category.count(),
    prisma.product.count({ where: { stock: { lte: 10 } } }),
    prisma.purchaseOrder.count({ where: { status: 'pending', ...timeFilter } }),
    prisma.purchaseOrder.count({ where: { status: 'received', ...timeFilter } }),
    prisma.inventoryTransaction.count({ where: timeFilter }),
    prisma.product.aggregate({
      _sum: { stock: true },
    }),
    prisma.product.findMany({
      where: { stock: { lte: 20 } },
      orderBy: { stock: 'asc' },
      take: 5,
      select: { id: true, name: true, stock: true },
    }),
    prisma.inventoryTransaction.findMany({
      where: timeFilter,
      orderBy: { createdAt: 'asc' },
      select: { change: true, createdAt: true },
    }),
    prisma.employee.findMany({
      where: timeFilter,
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: { role: true, department: true },
    }),
    prisma.inventoryTransaction.findMany({
      where: timeFilter,
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: { product: true },
    }),
    prisma.purchaseOrder.findMany({
      where: timeFilter,
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: { supplier: true, lines: true },
    }),
  ]);

  const totalStockUnits = stockAggregate._sum.stock ?? 0;
  const maxLowStock = Math.max(...lowStockProducts.map((product) => product.stock), 1);

  const inventoryMovementByDay =
    rangeDays === null
      ? Array.from(
          inventoryMovementSeries.reduce((map, transaction) => {
            const monthKey = transaction.createdAt.toISOString().slice(0, 7);
            const monthDate = new Date(`${monthKey}-01T00:00:00.000Z`);
            const current = map.get(monthKey) ?? {
              key: monthKey,
              label: new Intl.DateTimeFormat('en', { month: 'short', year: '2-digit' }).format(monthDate),
              net: 0,
            };
            current.net += transaction.change;
            map.set(monthKey, current);
            return map;
          }, new Map<string, { key: string; label: string; net: number }>()),
        )
          .map(([, value]) => value)
          .sort((a, b) => a.key.localeCompare(b.key))
          .slice(-12)
      : Array.from({ length: rangeDays }).map((_, index) => {
          const date = new Date(rangeStart as Date);
          date.setDate((rangeStart as Date).getDate() + index);
          const key = date.toISOString().slice(0, 10);
          const label = new Intl.DateTimeFormat('en', { weekday: 'short' }).format(date);
          const net = inventoryMovementSeries
            .filter((transaction) => transaction.createdAt.toISOString().slice(0, 10) === key)
            .reduce((sum, transaction) => sum + transaction.change, 0);

          return { key, label, net };
        });

  const maxMovementMagnitude = Math.max(...inventoryMovementByDay.map((day) => Math.abs(day.net)), 1);

  return (
    <main className="min-h-screen bg-gray-50 p-8">
      <div className="mx-auto max-w-7xl space-y-8">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-600">Admin Overview</p>
          <h1 className="mt-2 text-4xl font-bold text-gray-900">Kosta Admin Dashboard</h1>
          <p className="mt-2 text-gray-600">Track HR health, inventory movement, and operational activity from one place.</p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-gray-500">Range:</span>
            <RangeChip href="/dashboard?range=7d" label="7 days" active={range === '7d'} />
            <RangeChip href="/dashboard?range=30d" label="30 days" active={range === '30d'} />
            <RangeChip href="/dashboard?range=all" label="All time" active={range === 'all'} />
            <span className="ml-2 text-sm text-gray-500">({rangeLabel})</span>
          </div>
        </div>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">HR Summary</h2>
            <Link href={`/employees${rangeQuery}`} className="text-sm font-medium text-blue-600 hover:text-blue-700">Manage employees</Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard title="Employees" value={String(employeeCount)} hint={`${activeEmployeeCount} active team members`} accent="bg-blue-500" />
            <StatCard title="Roles" value={String(roleCount)} hint="Role definitions in use" accent="bg-violet-500" />
            <StatCard title="Departments" value={String(departmentCount)} hint="Business units configured" accent="bg-emerald-500" />
            <StatCard title="Inactive Employees" value={String(employeeCount - activeEmployeeCount)} hint="People currently marked inactive" accent="bg-amber-500" />
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">Inventory Summary</h2>
            <span className="text-sm text-gray-500">{rangeLabel}</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard title="Products" value={String(productCount)} hint={`${totalStockUnits} total units on hand`} accent="bg-cyan-500" />
            <StatCard title="Suppliers" value={String(supplierCount)} hint="Vendor records available" accent="bg-fuchsia-500" />
            <StatCard title="Low Stock" value={String(lowStockCount)} hint="Products at or below 10 units" accent="bg-rose-500" />
            <StatCard title="Inventory Transactions" value={String(inventoryTransactionCount)} hint="Recorded stock movements" accent="bg-green-500" />
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">Purchasing Summary</h2>
            <span className="text-sm text-gray-500">{rangeLabel}</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard title="Pending POs" value={String(pendingPurchaseOrders)} hint="Awaiting receipt" accent="bg-orange-500" />
            <StatCard title="Received POs" value={String(receivedPurchaseOrders)} hint="Completed purchase orders" accent="bg-lime-500" />
            <StatCard title="Categories" value={String(categoryCount)} hint="Product groupings configured" accent="bg-indigo-500" />
            <StatCard title="Low Stock Ratio" value={`${productCount === 0 ? 0 : Math.round((lowStockCount / productCount) * 100)}%`} hint="Share of products needing attention" accent="bg-red-400" />
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-900">Quick Actions</h2>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <QuickLink href={`/employees/new${rangeQuery}`} title="Add Employee" description="Create a new employee record and assign role and department." />
            <QuickLink href={`/products/new${rangeQuery}`} title="Add Product" description="Register a new product with stock, category, and supplier." />
            <QuickLink href={`/purchase-orders/new${rangeQuery}`} title="Create Purchase Order" description="Start a supplier order and prepare incoming stock lines." />
            <QuickLink href={`/inventory-transactions/new${rangeQuery}`} title="Record Stock Change" description="Log stock adjustments and operational inventory movement." />
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">Operational Charts</h2>
            <p className="text-sm text-gray-500">Visual signals for stock pressure, PO flow, and movement trends.</p>
          </div>
          <div className="grid gap-4 xl:grid-cols-3">
            <ChartPanel title="Low-Stock Watch" subtitle="Products closest to running out right now.">
              <div className="space-y-3">
                {lowStockProducts.length === 0 ? (
                  <p className="text-sm text-gray-500">No low-stock products at the moment.</p>
                ) : (
                  lowStockProducts.map((product) => (
                    <div key={product.id}>
                      <div className="mb-1 flex items-center justify-between text-sm">
                        <span className="font-medium text-gray-700">{product.name}</span>
                        <span className="text-gray-500">{product.stock} units</span>
                      </div>
                      <div className="h-3 overflow-hidden rounded-full bg-gray-100">
                        <div
                          className="h-full rounded-full bg-rose-500"
                          style={{ width: `${Math.max((product.stock / maxLowStock) * 100, 8)}%` }}
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </ChartPanel>

            <ChartPanel title="Purchase-Order Status Split" subtitle={`How many purchase orders are pending versus received (${rangeLabel.toLowerCase()}).`}>
              <DonutChart pending={pendingPurchaseOrders} received={receivedPurchaseOrders} />
            </ChartPanel>

            <ChartPanel title="Recent Inventory Movement" subtitle={range === 'all' ? 'Net monthly stock movement across all time (last 12 months shown).' : `Net stock movement across the ${rangeLabel.toLowerCase()}.`}>
              <div className="space-y-3">
                {inventoryMovementByDay.map((day) => (
                  <div key={day.key} className="grid grid-cols-[42px_1fr_52px] items-center gap-3 text-sm">
                    <span className="text-gray-500">{day.label}</span>
                    <div className="h-3 overflow-hidden rounded-full bg-gray-100">
                      <div
                        className={`h-full rounded-full ${day.net >= 0 ? 'bg-emerald-500' : 'bg-red-500'}`}
                        style={{ width: `${Math.max((Math.abs(day.net) / maxMovementMagnitude) * 100, day.net === 0 ? 0 : 8)}%` }}
                      />
                    </div>
                    <span className={`text-right font-medium ${day.net >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                      {day.net >= 0 ? '+' : ''}{day.net}
                    </span>
                  </div>
                ))}
              </div>
            </ChartPanel>
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">Recent Activity</h2>
            <p className="text-sm text-gray-500">Latest operational events across HR and inventory ({rangeLabel.toLowerCase()}).</p>
          </div>
          <div className="grid gap-4 xl:grid-cols-3">
            <ActivityPanel title="Latest Employees" href={`/employees${rangeQuery}`} hrefLabel="View all" emptyText="No employees yet.">
              {recentEmployees.map((employee) => (
                <div key={employee.id} className="rounded-xl border border-gray-100 p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-medium text-gray-900">{employee.name}</div>
                      <div className="text-sm text-gray-500">{employee.role?.name || 'No role'} • {employee.department?.name || 'No department'}</div>
                    </div>
                    <span className={`rounded-full px-2 py-1 text-xs font-medium ${employee.isActive ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                      {employee.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <div className="mt-2 text-xs text-gray-400">Joined {formatDate(employee.createdAt)}</div>
                </div>
              ))}
            </ActivityPanel>

            <ActivityPanel title="Latest Inventory Moves" href={`/inventory-transactions${rangeQuery}`} hrefLabel="View all" emptyText="No inventory transactions recorded.">
              {recentTransactions.map((transaction) => (
                <div key={transaction.id} className="rounded-xl border border-gray-100 p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-medium text-gray-900">{transaction.product?.name || `Product #${transaction.productId}`}</div>
                      <div className="text-sm text-gray-500">{transaction.reason}</div>
                    </div>
                    <span className={`rounded-full px-2 py-1 text-xs font-medium ${transaction.change >= 0 ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                      {transaction.change >= 0 ? '+' : ''}{transaction.change}
                    </span>
                  </div>
                  <div className="mt-2 text-xs text-gray-400">{formatDate(transaction.createdAt)}</div>
                </div>
              ))}
            </ActivityPanel>

            <ActivityPanel title="Latest Purchase Orders" href={`/purchase-orders${rangeQuery}`} hrefLabel="View all" emptyText="No purchase orders created yet.">
              {recentPurchaseOrders.map((purchaseOrder) => (
                <div key={purchaseOrder.id} className="rounded-xl border border-gray-100 p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-medium text-gray-900">PO #{purchaseOrder.id}</div>
                      <div className="text-sm text-gray-500">{purchaseOrder.supplier?.name || 'Unknown supplier'} • {purchaseOrder.lines.length} line(s)</div>
                    </div>
                    <span className={`rounded-full px-2 py-1 text-xs font-medium ${purchaseOrder.status === 'received' ? 'bg-lime-50 text-lime-700' : 'bg-orange-50 text-orange-700'}`}>
                      {purchaseOrder.status}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs text-gray-400">
                    <span>{formatDate(purchaseOrder.createdAt)}</span>
                    <span>Total {purchaseOrder.total.toFixed(2)}</span>
                  </div>
                </div>
              ))}
            </ActivityPanel>
          </div>
        </section>
      </div>
    </main>
  );
}
