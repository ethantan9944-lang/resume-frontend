'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { isAuthenticated } from '@/lib/auth';
import api from '@/lib/api';
import AppLayout from '@/components/AppLayout';

interface DashboardStats {
  totalBids: number;
  respondedBids: number;
  uniqueCompanies: number;
  avgAtsScore: number;
  statusCounts?: {
    pending: number;
    got_response: number;
    interviewing: number;
    completed: number;
    rejected: number;
  };
}

type DateFilter = 'all' | 'today' | 'yesterday' | 'thisWeek' | 'lastWeek' | 'thisMonth' | 'custom';

const FILTER_LABELS: { key: DateFilter; label: string }[] = [
  { key: 'all', label: 'All Time' },
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: 'thisWeek', label: 'This Week' },
  { key: 'lastWeek', label: 'Last Week' },
  { key: 'thisMonth', label: 'This Month' },
  { key: 'custom', label: 'Custom' },
];

function StatCard({
  title,
  value,
  subtitle,
  icon,
  iconColor,
}: {
  title: string;
  value: string | number;
  subtitle: string;
  icon: React.ReactNode;
  iconColor: string;
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/[0.06] bg-[#0a1020]/75 backdrop-blur-sm p-5 transition-all duration-200 hover:border-white/10 flex items-center justify-between gap-4">
      <div
        className="absolute -top-6 -right-6 w-28 h-28 rounded-full blur-2xl opacity-25 pointer-events-none"
        style={{ backgroundColor: iconColor }}
      />
      <div className="relative flex-1 min-w-0">
        <p className="text-base text-gray-300 mb-1">{title}</p>
        <p className="text-4xl font-bold text-white mb-1">{value}</p>
        <p className="text-base text-gray-400">{subtitle}</p>
      </div>
      <div
        className="relative flex items-center justify-center w-11 h-11 rounded-full shrink-0 self-center [&_svg]:w-9 [&_svg]:h-9 [&_svg]:block [&_svg]:shrink-0"
        style={{
          color: iconColor,
          backgroundColor: `${iconColor}18`,
          boxShadow: `0 0 20px ${iconColor}40, 0 0 36px ${iconColor}20`,
        }}
      >
        {icon}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dateFilter, setDateFilter] = useState<DateFilter>('all');
  const [customDateFrom, setCustomDateFrom] = useState('');
  const [customDateTo, setCustomDateTo] = useState('');

  const getDateRange = (filter: DateFilter): { dateFrom?: string; dateTo?: string } => {
    const startOfLocalDay = (d: Date): string =>
      new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0).toISOString();
    const endOfLocalDay = (d: Date): string =>
      new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999).toISOString();

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    switch (filter) {
      case 'today':
        return { dateFrom: startOfLocalDay(today), dateTo: endOfLocalDay(today) };
      case 'yesterday': {
        const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
        return { dateFrom: startOfLocalDay(yesterday), dateTo: endOfLocalDay(yesterday) };
      }
      case 'thisWeek': {
        const weekStart = new Date(today.getFullYear(), today.getMonth(), today.getDate() - today.getDay());
        return { dateFrom: startOfLocalDay(weekStart), dateTo: endOfLocalDay(today) };
      }
      case 'lastWeek': {
        const lastWeekStart = new Date(today.getFullYear(), today.getMonth(), today.getDate() - today.getDay() - 7);
        const lastWeekEnd = new Date(lastWeekStart.getFullYear(), lastWeekStart.getMonth(), lastWeekStart.getDate() + 6);
        return { dateFrom: startOfLocalDay(lastWeekStart), dateTo: endOfLocalDay(lastWeekEnd) };
      }
      case 'thisMonth': {
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        return { dateFrom: startOfLocalDay(monthStart), dateTo: endOfLocalDay(today) };
      }
      case 'custom': {
        const result: { dateFrom?: string; dateTo?: string } = {};
        if (customDateFrom) {
          const [y, m, d] = customDateFrom.split('-').map(Number);
          result.dateFrom = startOfLocalDay(new Date(y, m - 1, d));
        }
        if (customDateTo) {
          const [y, m, d] = customDateTo.split('-').map(Number);
          result.dateTo = endOfLocalDay(new Date(y, m - 1, d));
        }
        return result;
      }
      default:
        return {};
    }
  };

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const dateRange = getDateRange(dateFilter);
      const params: Record<string, string> = {};
      if (dateRange.dateFrom) params.dateFrom = dateRange.dateFrom;
      if (dateRange.dateTo) params.dateTo = dateRange.dateTo;

      const statsRes = await api.get('/bids/dashboard', { params });
      setStats(statsRes.data);
      setError('');
    } catch (err: any) {
      if (err.response?.status === 401) {
        router.push('/login');
      } else {
        setError('Failed to load dashboard. Please check if the backend is running.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push('/login');
      return;
    }
    loadDashboard();
  }, [router, dateFilter, customDateFrom, customDateTo]);

  const inProgress =
    (stats?.statusCounts?.got_response ?? 0) +
    (stats?.statusCounts?.interviewing ?? 0) +
    (stats?.statusCounts?.completed ?? 0);

  return (
    <AppLayout>
      <div className="px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-1">Dashboard</h1>
          <p className="text-gray-400">Track your bidding performance in real time</p>
        </div>

        <div className="flex flex-wrap items-center gap-1 mb-8 p-1.5 rounded-2xl border border-white/[0.06] bg-[#0a1020]/60">
          {FILTER_LABELS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              onClick={() => setDateFilter(key)}
              className={`px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                dateFilter === key
                  ? 'bg-[#0084ff] text-white shadow-[0_2px_12px_rgba(0,132,255,0.35)]'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {dateFilter === 'custom' && (
          <div className="rounded-2xl border border-white/[0.06] bg-[#0a1020]/70 p-5 mb-6">
            <h3 className="text-sm font-semibold text-white mb-4">Custom Date Range</h3>
            <div className="flex gap-4 flex-wrap">
              <div className="flex-1 min-w-[180px]">
                <label className="block mb-2 text-xs font-medium text-gray-400 uppercase tracking-wider">From</label>
                <input
                  type="date"
                  className="w-full py-2.5 px-3 rounded-xl text-sm bg-white/5 border border-white/10 text-white focus:outline-none focus:border-purple-500/50"
                  value={customDateFrom}
                  onChange={(e) => setCustomDateFrom(e.target.value)}
                />
              </div>
              <div className="flex-1 min-w-[180px]">
                <label className="block mb-2 text-xs font-medium text-gray-400 uppercase tracking-wider">To</label>
                <input
                  type="date"
                  className="w-full py-2.5 px-3 rounded-xl text-sm bg-white/5 border border-white/10 text-white focus:outline-none focus:border-purple-500/50"
                  value={customDateTo}
                  onChange={(e) => setCustomDateTo(e.target.value)}
                />
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-3 px-5 py-3.5 mb-6 rounded-xl bg-red-950/60 border border-red-800/50 text-red-300 text-sm">
            {error}
          </div>
        )}

        {loading && !stats ? (
          <div className="flex justify-center items-center min-h-[300px] text-gray-400">Loading...</div>
        ) : stats ? (
          <>
            <div className="grid grid-cols-3 gap-4 mb-4">
              <StatCard
                title="Total Bids"
                value={stats.totalBids}
                subtitle="All time"
                iconColor="#38bdf8"
                icon={
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M12 3v2.25m0 13.5V21m8.25-10.5a8.25 8.25 0 11-16.5 0 8.25 8.25 0 0116.5 0z" />
                  </svg>
                }
              />
              <StatCard
                title="Companies"
                value={stats.uniqueCompanies}
                subtitle="Total companies"
                iconColor="#2dd4bf"
                icon={
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5a1.125 1.125 0 00-1.125-1.125H3.375a1.125 1.125 0 00-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
                  </svg>
                }
              />
              <StatCard
                title="Avg ATS Score"
                value={`${stats.avgAtsScore != null ? Math.round(stats.avgAtsScore) : 0}%`}
                subtitle="Average score"
                iconColor="#a855f7"
                icon={
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
                  </svg>
                }
              />
            </div>

            <div className="grid grid-cols-4 gap-4 mb-4">
              <StatCard
                title="In Progress"
                value={inProgress}
                subtitle="Currently active"
                iconColor="#a855f7"
                icon={
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M7.5 3h9M7.5 21h9M8 3v3.5c0 1.2 1.8 2.8 4 4.5-2.2 1.7-4 3.3-4 4.5V21M16 3v3.5c0 1.2-1.8 2.8-4 4.5 2.2 1.7 4 3.3 4 4.5V21" />
                  </svg>
                }
              />
              <StatCard
                title="Pending"
                value={stats.statusCounts?.pending ?? 0}
                subtitle="Awaiting response"
                iconColor="#f97316"
                icon={
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                }
              />
            </div>

            <div className="grid grid-cols-4 gap-4">
              <StatCard
                title="Got Response"
                value={stats.statusCounts?.got_response ?? 0}
                subtitle="Responses received"
                iconColor="#22c55e"
                icon={
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
                  </svg>
                }
              />
              <StatCard
                title="Interviewing"
                value={stats.statusCounts?.interviewing ?? 0}
                subtitle="In interview"
                iconColor="#a855f7"
                icon={
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
                  </svg>
                }
              />
              <StatCard
                title="Completed"
                value={stats.statusCounts?.completed ?? 0}
                subtitle="Successfully closed"
                iconColor="#22c55e"
                icon={
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                }
              />
              <StatCard
                title="Rejected"
                value={stats.statusCounts?.rejected ?? 0}
                subtitle="Not selected"
                iconColor="#ef4444"
                icon={
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                }
              />
            </div>
          </>
        ) : null}
      </div>
    </AppLayout>
  );
}
