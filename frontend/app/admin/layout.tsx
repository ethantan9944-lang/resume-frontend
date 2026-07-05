'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { getCurrentUser, isAdmin, logout } from '@/lib/auth';

const SIDEBAR_LINKS = [
  { href: '/admin', label: 'Dashboard' },
  { href: '/admin/users', label: 'Users' },
  { href: '/admin/bids', label: 'Bids' },
  { href: '/admin/reports', label: 'Reports' },
] as const;

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [allowed, setAllowed] = useState<boolean | null>(null);

  useEffect(() => {
    const check = async () => {
      const user = await getCurrentUser();
      if (!user) {
        router.replace('/login');
        return;
      }
      if (!isAdmin(user)) {
        router.replace('/dashboard');
        return;
      }
      setAllowed(true);
    };
    check();
  }, [router]);

  if (allowed === null) {
    return (
      <div className="min-h-screen bg-[#f5f5f5] flex items-center justify-center">
        <div className="text-black text-lg">Loading...</div>
      </div>
    );
  }

  if (!allowed) return null;

  return (
    <div className="min-h-screen bg-[#f5f5f5] flex">
      {/* Left sidebar - app colors */}
      <aside className="w-56 shrink-0 bg-white border-r border-black/10 shadow-sm flex flex-col sticky top-0 h-screen">
        <div className="p-4 border-b border-black/8">
          <h2 className="text-black text-xl font-bold tracking-tight m-0">Resume Builder</h2>
          <p className="text-black/60 text-xs mt-1">Admin</p>
        </div>
        <nav className="flex-1 py-4 px-3">
          <ul className="list-none m-0 p-0 flex flex-col gap-0.5">
            {SIDEBAR_LINKS.map(({ href, label }) => {
              const isActive =
                href === '/admin' ? pathname === '/admin' : pathname.startsWith(href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    className={`block py-2.5 px-3 rounded text-sm font-medium transition-all duration-200 ${
                      isActive
                        ? 'text-blue-600 bg-blue-50 font-semibold'
                        : 'text-black hover:text-blue-600 hover:bg-blue-50/50'
                    }`}
                  >
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="p-3 border-t border-black/8">
          <button
            type="button"
            onClick={() => logout()}
            className="w-full py-2.5 px-3 rounded text-sm font-medium text-black/70 hover:text-red-600 hover:bg-red-50/50 transition-all duration-200 text-left"
          >
            Logout
          </button>
        </div>
      </aside>
      {/* Main content */}
      <main className="flex-1 overflow-auto">
        <div className="max-w-[1400px] mx-auto px-8 py-8">{children}</div>
      </main>
    </div>
  );
}
