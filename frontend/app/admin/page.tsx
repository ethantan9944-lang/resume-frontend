'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '@/lib/api';

interface Stats {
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
  distinctUsers?: number;
}

type DateFilter = 'all' | 'today' | 'thisWeek' | 'thisMonth' | 'custom';

function getDateRange(filter: DateFilter, customFrom?: string, customTo?: string): { dateFrom?: string; dateTo?: string } {
  const startOfLocalDay = (d: Date): string =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0).toISOString();
  const endOfLocalDay = (d: Date): string =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999).toISOString();

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  switch (filter) {
    case 'today':
      return { dateFrom: startOfLocalDay(today), dateTo: endOfLocalDay(today) };
    case 'thisWeek': {
      const mon = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (today.getDay() || 7) + 1);
      return { dateFrom: startOfLocalDay(mon), dateTo: endOfLocalDay(today) };
    }
    case 'thisMonth': {
      const first = new Date(now.getFullYear(), now.getMonth(), 1);
      return { dateFrom: startOfLocalDay(first), dateTo: endOfLocalDay(today) };
    }
    case 'custom': {
      const result: { dateFrom?: string; dateTo?: string } = {};
      if (customFrom) {
        const [y, m, d] = customFrom.split('-').map(Number);
        result.dateFrom = startOfLocalDay(new Date(y, m - 1, d));
      }
      if (customTo) {
        const [y, m, d] = customTo.split('-').map(Number);
        result.dateTo = endOfLocalDay(new Date(y, m - 1, d));
      }
      return result;
    }
    default:
      return {};
  }
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dateFilter, setDateFilter] = useState<DateFilter>('all');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      setLoading(true);
      setError('');
      try {
        const { dateFrom, dateTo } = getDateRange(dateFilter, customFrom, customTo);
        const params: Record<string, string> = {};
        if (dateFrom) params.dateFrom = dateFrom;
        if (dateTo) params.dateTo = dateTo;
        const res = await api.get<Stats>('/admin/stats', { params });
        if (!cancelled) setStats(res.data);
      } catch (e: any) {
        if (!cancelled) setError(e.response?.data?.message || 'Failed to load stats');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    run();
    return () => { cancelled = true; };
  }, [dateFilter, customFrom, customTo]);

  return (
    <div>
      <h1 className="text-2xl font-bold text-black mb-6">Admin Dashboard</h1>

      <div className="flex flex-wrap gap-2 items-center mb-6">
        {(['all', 'today', 'thisWeek', 'thisMonth', 'custom'] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setDateFilter(f)}
            className={`py-2 px-4 rounded text-sm font-medium uppercase tracking-wider ${
              dateFilter === f
                ? 'bg-blue-600 text-white shadow-md hover:bg-blue-700'
                : 'bg-white border border-black/12 text-black hover:bg-blue-50/50'
            }`}
          >
            {f === 'all' ? 'All time' : f === 'thisWeek' ? 'This week' : f === 'thisMonth' ? 'This month' : f}
          </button>
        ))}
      </div>
      {dateFilter === 'custom' && (
        <div className="flex gap-4 items-end mb-4">
          <label className="flex flex-col gap-1 text-sm font-medium text-black">
            From
            <input
              type="date"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              className="py-2 px-3 border border-black/20 rounded bg-white text-black focus:outline-none focus:border-blue-600"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-black">
            To
            <input
              type="date"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              className="py-2 px-3 border border-black/20 rounded bg-white text-black focus:outline-none focus:border-blue-600"
            />
          </label>
        </div>
      )}

      {error && (
        <div className="p-4 rounded mb-4 border-l-4 font-medium bg-yellow-100 border-yellow-400 text-black">{error}</div>
      )}

      {loading && !stats ? (
        <div className="text-black/60">Loading...</div>
      ) : stats ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 mb-8">
          <div className="bg-white border border-black/8 rounded-lg p-4 shadow-sm hover:shadow-md transition-all">
            <div className="text-xs text-black/60 uppercase tracking-wider font-medium mb-2">Total Bids</div>
            <div className="text-2xl font-semibold text-black leading-snug">{stats.totalBids}</div>
          </div>
          <div className="bg-white border border-black/8 rounded-lg p-4 shadow-sm hover:shadow-md transition-all border-l-4 border-l-indigo-400/80">
            <div className="text-xs text-black/60 uppercase tracking-wider font-medium mb-2">In progress</div>
            <div className="text-2xl font-semibold text-black leading-snug">
              {(stats.statusCounts?.got_response ?? 0) + (stats.statusCounts?.interviewing ?? 0) + (stats.statusCounts?.completed ?? 0)}
            </div>
          </div>
          <div className="bg-white border border-black/8 rounded-lg p-4 shadow-sm hover:shadow-md transition-all">
            <div className="text-xs text-black/60 uppercase tracking-wider font-medium mb-2">Companies</div>
            <div className="text-2xl font-semibold text-black leading-snug">{stats.uniqueCompanies}</div>
          </div>
          <div className="bg-white border border-black/8 rounded-lg p-4 shadow-sm hover:shadow-md transition-all">
            <div className="text-xs text-black/60 uppercase tracking-wider font-medium mb-2">Avg ATS</div>
            <div className="text-2xl font-semibold text-black leading-snug">
              {stats.avgAtsScore != null ? Math.round(stats.avgAtsScore) : 0}%
            </div>
          </div>
          <div className="bg-white border border-black/8 rounded-lg p-4 shadow-sm hover:shadow-md transition-all">
            <div className="text-xs text-black/60 uppercase tracking-wider font-medium mb-2">Active Users</div>
            <div className="text-2xl font-semibold text-black leading-snug">{stats.distinctUsers ?? 0}</div>
          </div>
          <div className="bg-white border border-black/8 rounded-lg p-4 shadow-sm hover:shadow-md transition-all border-l-4 border-l-amber-500/80">
            <div className="text-xs text-black/60 uppercase tracking-wider font-medium mb-2">Pending</div>
            <div className="text-2xl font-semibold text-black leading-snug">{stats.statusCounts?.pending ?? 0}</div>
          </div>
          <div className="bg-white border border-black/8 rounded-lg p-4 shadow-sm hover:shadow-md transition-all border-l-4 border-l-sky-500/80">
            <div className="text-xs text-black/60 uppercase tracking-wider font-medium mb-2">Got Response</div>
            <div className="text-2xl font-semibold text-black leading-snug">{stats.statusCounts?.got_response ?? 0}</div>
          </div>
          <div className="bg-white border border-black/8 rounded-lg p-4 shadow-sm hover:shadow-md transition-all border-l-4 border-l-indigo-500/80">
            <div className="text-xs text-black/60 uppercase tracking-wider font-medium mb-2">Interviewing</div>
            <div className="text-2xl font-semibold text-black leading-snug">{stats.statusCounts?.interviewing ?? 0}</div>
          </div>
          <div className="bg-white border border-black/8 rounded-lg p-4 shadow-sm hover:shadow-md transition-all border-l-4 border-l-emerald-500/80">
            <div className="text-xs text-black/60 uppercase tracking-wider font-medium mb-2">Completed</div>
            <div className="text-2xl font-semibold text-black leading-snug">{stats.statusCounts?.completed ?? 0}</div>
          </div>
          <div className="bg-white border border-black/8 rounded-lg p-4 shadow-sm hover:shadow-md transition-all border-l-4 border-l-rose-500/80">
            <div className="text-xs text-black/60 uppercase tracking-wider font-medium mb-2">Rejected</div>
            <div className="text-2xl font-semibold text-black leading-snug">{stats.statusCounts?.rejected ?? 0}</div>
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-4">
        <Link
          href="/admin/users"
          className="inline-flex items-center gap-2 py-3 px-5 bg-blue-600 text-white rounded-lg font-medium shadow-md hover:bg-blue-700 transition-all"
        >
          Manage Users
        </Link>
        <Link
          href="/admin/bids"
          className="inline-flex items-center gap-2 py-3 px-5 bg-white border border-black/12 text-black rounded-lg font-medium hover:bg-blue-50/50 transition-all"
        >
          Bid Management &amp; Analysis
        </Link>
      </div>
    </div>
  );
}
