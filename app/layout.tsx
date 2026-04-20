import type { Metadata } from "next";
import Link from 'next/link';
import { Geist, Geist_Mono } from "next/font/google";
import LogoutButton from '@/app/components/logout-button';
import { getCurrentSession } from '@/lib/auth';
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "KOSTA POS",
  description: "KOSTA POS management system",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getCurrentSession();
  const navLinks = session?.role === 'admin'
    ? [
        { href: '/dashboard', label: 'Dashboard' },
        { href: '/orders', label: 'Sales' },
        { href: '/products', label: 'Products' },
        { href: '/categories', label: 'Categories' },
        { href: '/suppliers', label: 'Suppliers' },
        { href: '/purchase-orders', label: 'Purchase Orders' },
        { href: '/inventory-transactions', label: 'Inventory' },
        { href: '/employees', label: 'Employees' },
      ]
    : session
      ? [
          { href: '/', label: 'Home' },
          { href: '/orders', label: 'Orders' },
        ]
      : [];

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-gray-50 text-gray-900">
        {session && (
          <header className="border-b border-gray-200 bg-white">
            <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-6 py-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-6">
                <div className="flex items-center gap-4">
                  <Link href={session.role === 'admin' ? '/dashboard' : '/'} className="text-lg font-semibold text-gray-900">
                    KOSTA POS
                  </Link>
                  <span className="text-sm text-gray-500">
                    {session.name} · {session.role}
                  </span>
                </div>
                {navLinks.length > 0 && (
                  <nav className="flex flex-wrap items-center gap-2">
                    {navLinks.map((link) => (
                      <Link
                        key={link.href}
                        href={link.href}
                        className="rounded-lg px-3 py-1.5 text-sm font-medium text-gray-600 transition hover:bg-gray-100 hover:text-gray-900"
                      >
                        {link.label}
                      </Link>
                    ))}
                  </nav>
                )}
              </div>
              <LogoutButton />
            </div>
          </header>
        )}
        <div className="flex-1">{children}</div>
      </body>
    </html>
  );
}
