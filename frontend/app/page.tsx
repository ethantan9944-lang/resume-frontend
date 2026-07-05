'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { isAuthenticated, getCurrentUser, isAdmin } from '@/lib/auth';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    const redirect = async () => {
      if (!isAuthenticated()) {
        router.replace('/login');
        return;
      }
      const user = await getCurrentUser();
      router.replace(user && isAdmin(user) ? '/admin' : '/dashboard');
    };
    redirect();
  }, [router]);

  // Show loading while redirecting
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div>Loading...</div>
    </div>
  );
}

