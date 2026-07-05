'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { getCurrentUser, isAdmin, logout, User } from '@/lib/auth';

export default function Nav() {
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
      setLoading(false);
    };
    fetchUser();
  }, []);

  const admin = isAdmin(user);

  return (
    <nav className="bg-white border-b border-black/8 px-8 py-4 flex justify-between items-center sticky top-0 z-[1000] shadow-sm">
      <h2 className="text-black text-2xl font-bold tracking-tight m-0 flex items-center gap-2">Resume Builder</h2>
      <ul className="flex gap-1 list-none m-0 p-0">
        <li>
          <Link 
            href="/dashboard" 
            className={`text-black font-medium transition-all duration-200 relative py-2 px-4 rounded text-sm block ${
              pathname === '/dashboard' 
                ? 'text-blue-600 bg-blue-50 font-semibold' 
                : 'hover:text-blue-600 hover:bg-blue-50/50'
            }`}
          >
            Dashboard
          </Link>
        </li>
        {!admin && (
          <>
            <li>
              <Link 
                href="/bids/new" 
                className={`text-black font-medium transition-all duration-200 relative py-2 px-4 rounded text-sm block ${
                  pathname === '/bids/new' 
                    ? 'text-blue-600 bg-blue-50 font-semibold' 
                    : 'hover:text-blue-600 hover:bg-blue-50/50'
                }`}
              >
                New Bid
              </Link>
            </li>
            <li>
              <Link 
                href="/bids" 
                className={`text-black font-medium transition-all duration-200 relative py-2 px-4 rounded text-sm block ${
                  pathname?.startsWith('/bids') && pathname !== '/bids/new' 
                    ? 'text-blue-600 bg-blue-50 font-semibold' 
                    : 'hover:text-blue-600 hover:bg-blue-50/50'
                }`}
              >
                Bids
              </Link>
            </li>
            <li>
              <Link 
                href="/settings" 
                className={`text-black font-medium transition-all duration-200 relative py-2 px-4 rounded text-sm block ${
                  pathname === '/settings' 
                    ? 'text-blue-600 bg-blue-50 font-semibold' 
                    : 'hover:text-blue-600 hover:bg-blue-50/50'
                }`}
              >
                Settings
              </Link>
            </li>
          </>
        )}
        {admin && (
          <>
            <li>
              <Link 
                href="/admin" 
                className={`text-black font-medium transition-all duration-200 relative py-2 px-4 rounded text-sm block ${
                  pathname?.startsWith('/admin') 
                    ? 'text-blue-600 bg-blue-50 font-semibold' 
                    : 'hover:text-blue-600 hover:bg-blue-50/50'
                }`}
              >
                Admin
              </Link>
            </li>
            <li>
              <Link 
                href="/report" 
                className={`text-black font-medium transition-all duration-200 relative py-2 px-4 rounded text-sm block ${
                  pathname === '/report' 
                    ? 'text-blue-600 bg-blue-50 font-semibold' 
                    : 'hover:text-blue-600 hover:bg-blue-50/50'
                }`}
              >
                Report
              </Link>
            </li>
          </>
        )}
        {!loading && user && (
          <li>
            <button
              type="button"
              onClick={() => logout()}
              className="text-slate-600 hover:text-red-600 font-medium py-2 px-4 rounded text-sm transition-colors"
            >
              Logout
            </button>
          </li>
        )}
      </ul>
    </nav>
  );
}
