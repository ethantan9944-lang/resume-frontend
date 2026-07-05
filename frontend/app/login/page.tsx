'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { login, isAuthenticated, getCurrentUser, isAdmin } from '@/lib/auth';

function LockIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.5}
        d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z"
      />
    </svg>
  );
}

function GradientLockIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <defs>
        <linearGradient id="lockStrokeGrad" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop stopColor="#00d2ff" />
          <stop offset="0.5" stopColor="#3b82f6" />
          <stop offset="1" stopColor="#d946ef" />
        </linearGradient>
      </defs>
      <path
        d="M8 10.5V8a4 4 0 118 0v2.5"
        stroke="url(#lockStrokeGrad)"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect
        x="6"
        y="10.5"
        width="12"
        height="9"
        rx="2"
        stroke="url(#lockStrokeGrad)"
        strokeWidth={1.5}
      />
      <circle cx="12" cy="14.5" r="1.1" fill="#e0f2fe" />
      <path d="M12 15.5v1.5" stroke="#e0f2fe" strokeWidth={1.2} strokeLinecap="round" />
    </svg>
  );
}

function UserIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.5}
        d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"
      />
    </svg>
  );
}

function EyeIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.5}
        d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z"
      />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  );
}

function EyeOffIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.5}
        d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88"
      />
    </svg>
  );
}

function ArrowRightIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
    </svg>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const redirect = async () => {
      if (!isAuthenticated()) return;
      const user = await getCurrentUser();
      router.replace(user && isAdmin(user) ? '/admin' : '/dashboard');
    };
    redirect();
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { user } = await login({ email, password });
      router.push(user?.isAdmin ? '/admin' : '/dashboard');
      router.refresh();
    } catch (err: any) {
      if (err.response?.data?.message) {
        setError(err.response.data.message);
      } else if (err.message) {
        setError(err.message);
      } else if (err.code === 'ECONNREFUSED' || err.message?.includes('Network')) {
        setError('Cannot connect to backend. Please make sure the backend server is running on http://localhost:3001');
      } else {
        setError('Login failed. Please check your credentials and try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center bg-cover bg-center bg-no-repeat p-4 bg-gradient-to-br from-[#050a15] via-[#0a1020] to-[#0f0a1a]"
      style={{ backgroundImage: 'url(/login-bg.png)' }}
    >
      <div className="w-full max-w-[480px] rounded-3xl p-[1.5px] bg-[linear-gradient(135deg,rgba(0,210,255,0.75)_0%,rgba(59,130,246,0.25)_35%,rgba(124,58,237,0.25)_65%,rgba(217,70,239,0.75)_100%)] shadow-[0_0_24px_rgba(0,210,255,0.12),0_0_36px_rgba(217,70,239,0.18)]">
        <div className="rounded-3xl bg-[#0a1020]/80 backdrop-blur-2xl px-10 py-12">
          <div className="flex flex-col items-center mb-10">
            <div className="mb-6 rounded-2xl p-[1.5px] bg-gradient-to-br from-[#00d2ff] via-[#3b82f6] to-[#d946ef] shadow-[0_0_12px_rgba(0,210,255,0.35),0_0_20px_rgba(217,70,239,0.3)]">
              <div className="flex items-center justify-center w-16 h-16 rounded-[14px] bg-[#0a1020]">
                <GradientLockIcon className="w-9 h-9" />
              </div>
            </div>
            <h1 className="text-3xl font-bold text-white tracking-tight">Welcome Back</h1>
            <p className="mt-2.5 text-base text-gray-400">Sign in to continue to your account</p>
          </div>

          {error && (
            <div className="flex items-center gap-3 px-5 py-3.5 mb-7 rounded-lg bg-red-950/80 border border-red-800/50 text-red-300 text-base">
              <svg className="w-5 h-5 shrink-0 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
                />
              </svg>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="mb-6">
              <label className="block mb-2.5 text-xs font-medium text-gray-400 uppercase tracking-widest">
                Email
              </label>
              <div className="relative">
                <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500 pointer-events-none" />
                <input
                  type="email"
                  className="w-full py-3.5 pl-12 pr-4 rounded-xl text-base bg-white/5 border border-white/10 text-white placeholder:text-gray-500 focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/30 transition-colors"
                  placeholder="admin@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="mb-9">
              <label className="block mb-2.5 text-xs font-medium text-gray-400 uppercase tracking-widest">
                Password
              </label>
              <div className="relative">
                <LockIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="w-full py-3.5 pl-12 pr-12 rounded-xl text-base bg-white/5 border border-white/10 text-white placeholder:text-gray-500 focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/30 transition-colors"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOffIcon className="w-5 h-5" />
                  ) : (
                    <EyeIcon className="w-5 h-5" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-4 px-6 rounded-2xl text-base font-bold uppercase tracking-widest text-white bg-gradient-to-r from-[#0084ff] via-[#6366f1] to-[#9333ea] shadow-[0_4px_24px_rgba(0,132,255,0.4),0_4px_32px_rgba(147,51,234,0.35)] hover:from-[#0099ff] hover:via-[#818cf8] hover:to-[#a855f7] hover:shadow-[0_4px_28px_rgba(0,132,255,0.5),0_4px_36px_rgba(168,85,247,0.45)] disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2.5 transition-all duration-200"
              disabled={loading}
            >
              {loading ? 'Logging in...' : 'LOGIN'}
              {!loading && <ArrowRightIcon className="w-5 h-5" />}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
