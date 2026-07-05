'use client';

import { useEffect, useState, useCallback } from 'react';
import api from '@/lib/api';
import UserAutocomplete from '@/components/UserAutocomplete';

type DateFilter = 'all' | 'today' | 'yesterday' | 'thisWeek' | 'lastWeek' | 'thisMonth' | 'custom';

interface BidRow {
  _id: string;
  userId: { _id: string; email: string; firstName?: string; lastName?: string } | string;
  companyName?: string;
  jobTitle?: string;
  responded: boolean;
  createdAt: string;
  atsScore?: number;
}

function getDateRange(
  filter: DateFilter,
  customFrom?: string,
  customTo?: string
): { dateFrom?: string; dateTo?: string } {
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
      const y = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
      return { dateFrom: startOfLocalDay(y), dateTo: endOfLocalDay(y) };
    }
    case 'thisWeek': {
      const mon = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (today.getDay() || 7) + 1);
      return { dateFrom: startOfLocalDay(mon), dateTo: endOfLocalDay(today) };
    }
    case 'lastWeek': {
      const mon = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (today.getDay() || 7) + 1 - 7);
      const sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6);
      return { dateFrom: startOfLocalDay(mon), dateTo: endOfLocalDay(sun) };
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

const LIMIT_OPTIONS = [10, 20, 50, 100] as const;

export default function AdminBidsPage() {
  const [bids, setBids] = useState<BidRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dateFilter, setDateFilter] = useState<DateFilter>('all');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [userId, setUserId] = useState<string | undefined>(undefined);
  const [company, setCompany] = useState('');
  const [country, setCountry] = useState('');
  const [jobTitleFilter, setJobTitleFilter] = useState('');
  const [jobDescription, setJobDescription] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { dateFrom, dateTo } = getDateRange(dateFilter, customFrom, customTo);
      const params: Record<string, string | number> = { page, limit };
      if (dateFrom) params.dateFrom = dateFrom;
      if (dateTo) params.dateTo = dateTo;
      if (userId) params.userId = userId;
      if (company.trim()) params.company = company.trim();
      if (country.trim()) params.country = country.trim();
      if (jobTitleFilter.trim()) params.jobTitle = jobTitleFilter.trim();
      if (jobDescription.trim()) params.jobDescription = jobDescription.trim();
      const res = await api.get<{ bids: BidRow[]; total: number; page: number; totalPages: number }>(
        '/admin/bids',
        { params }
      );
      setBids(res.data.bids || []);
      setTotal(res.data.total ?? 0);
      setPage(res.data.page ?? 1);
      setTotalPages(res.data.totalPages ?? 0);
    } catch (e: any) {
      setError(e.response?.data?.message || 'Failed to load bids');
    } finally {
      setLoading(false);
    }
  }, [dateFilter, customFrom, customTo, userId, page, limit, company, country, jobTitleFilter, jobDescription]);

  useEffect(() => {
    setPage(1);
  }, [dateFilter, userId, customFrom, customTo, limit, company, country, jobTitleFilter, jobDescription]);

  const clearFilters = () => {
    setCompany('');
    setCountry('');
    setJobTitleFilter('');
    setJobDescription('');
    setUserId(undefined);
    setDateFilter('all');
    setCustomFrom('');
    setCustomTo('');
    setPage(1);
  };

  useEffect(() => {
    load();
  }, [load]);

  const email = (b: BidRow) =>
    typeof b.userId === 'object' && b.userId?.email ? b.userId.email : (b.userId as string) || '—';

  const name = (b: BidRow): string => {
    if (typeof b.userId !== 'object' || !b.userId) return '—';
    const u = b.userId;
    const first = (u.firstName ?? '').trim();
    const last = (u.lastName ?? '').trim();
    if (first && last) return `${first} ${last}`;
    if (first) return first;
    if (last) return last;
    return '—';
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-black mb-6">Bid Management &amp; Analysis</h1>

      <div className="flex flex-wrap gap-4 items-center mb-6">
        <UserAutocomplete
          value={userId}
          onChange={setUserId}
          placeholder="All users"
        />
        {(
          [
            ['all', 'All time'],
            ['today', 'Today'],
            ['yesterday', 'Yesterday'],
            ['thisWeek', 'This week'],
            ['lastWeek', 'Last week'],
            ['thisMonth', 'This month'],
            ['custom', 'Custom'],
          ] as const
        ).map(([f, label]) => (
          <button
            key={f}
            type="button"
            onClick={() => setDateFilter(f as DateFilter)}
            className={`py-2 px-4 rounded text-sm font-medium uppercase tracking-wider ${
              dateFilter === f
                ? 'bg-blue-600 text-white shadow-md hover:bg-blue-700'
                : 'bg-white border border-black/12 text-black hover:bg-blue-50/50'
            }`}
          >
            {label}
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

      <div className="bg-white rounded-lg border border-black/8 p-4 mb-4 shadow-sm">
        <div className="flex justify-between items-center mb-3">
          <h2 className="text-base font-semibold text-black m-0">Filters</h2>
          <button
            type="button"
            onClick={clearFilters}
            className="py-1.5 px-3 rounded text-sm font-medium border border-black/20 text-black hover:bg-blue-50/50"
          >
            Clear filters
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="flex flex-col gap-1 text-sm font-medium text-black">
            Company name
            <input
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Filter by company..."
              className="py-2 px-3 border border-black/20 rounded bg-white text-black focus:outline-none focus:border-blue-600"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-black">
            Country
            <input
              type="text"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              placeholder="Filter by country..."
              className="py-2 px-3 border border-black/20 rounded bg-white text-black focus:outline-none focus:border-blue-600"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-black">
            Job title
            <input
              type="text"
              value={jobTitleFilter}
              onChange={(e) => setJobTitleFilter(e.target.value)}
              placeholder="Filter by job title..."
              className="py-2 px-3 border border-black/20 rounded bg-white text-black focus:outline-none focus:border-blue-600"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-black">
            Job description
            <input
              type="text"
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Search in description..."
              className="py-2 px-3 border border-black/20 rounded bg-white text-black focus:outline-none focus:border-blue-600"
            />
          </label>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded mb-4 border-l-4 font-medium bg-yellow-100 border-yellow-400 text-black">{error}</div>
      )}

      <div className="bg-white rounded-lg border border-black/8 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-black/8 flex justify-between items-center flex-wrap gap-3">
          <h2 className="text-lg font-semibold text-black">
            Bids <span className="text-black/60 font-normal">({total} total)</span>
          </h2>
          <label className="flex items-center gap-2 text-sm text-black/70">
            Per page
            <select
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
              className="py-1.5 px-2 border border-black/20 rounded bg-white text-black focus:outline-none focus:border-blue-600"
            >
              {LIMIT_OPTIONS.map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </label>
        </div>
        {loading ? (
          <div className="p-8 text-black/60 text-center">Loading...</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-gray-50 border-b border-black/8">
                    <th className="py-3 px-4 font-medium text-black">Name</th>
                    <th className="py-3 px-4 font-medium text-black">Email</th>
                    <th className="py-3 px-4 font-medium text-black">Company</th>
                    <th className="py-3 px-4 font-medium text-black">Job Title</th>
                    <th className="py-3 px-4 font-medium text-black">Status</th>
                    <th className="py-3 px-4 font-medium text-black">ATS</th>
                    <th className="py-3 px-4 font-medium text-black">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {bids.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 px-4 text-black/60 text-center">
                        No bids found for the selected filters.
                      </td>
                    </tr>
                  ) : (
                    bids.map((b) => (
                      <tr key={b._id} className="border-b border-black/8 hover:bg-blue-50/30">
                        <td className="py-3 px-4 text-black">{name(b)}</td>
                        <td className="py-3 px-4 text-black/80">{email(b)}</td>
                        <td className="py-3 px-4 text-black/80">{b.companyName || '—'}</td>
                        <td className="py-3 px-4 text-black/80">{b.jobTitle || '—'}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${
                              b.responded ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-black/70'
                            }`}
                          >
                            {b.responded ? 'Responded' : 'Pending'}</span>
                        </td>
                        <td className="py-3 px-4 text-black/70">
                          {b.atsScore != null ? `${Math.round(b.atsScore)}%` : '—'}
                        </td>
                        <td className="py-3 px-4 text-black/60 text-sm">
                          {b.createdAt
                            ? new Date(b.createdAt).toLocaleDateString(undefined, {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : '—'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {total > 0 && (
              <div className="p-4 border-t border-black/8 flex flex-wrap items-center justify-between gap-4">
                <div className="text-sm text-black/70">
                  Showing {(page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPage(1)}
                    disabled={page <= 1}
                    className="py-2 px-2.5 rounded border border-black/20 text-black text-sm disabled:opacity-50 hover:bg-blue-50/50"
                    title="First page"
                  >
                    First
                  </button>
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page <= 1}
                    className="py-2 px-2.5 rounded border border-black/20 text-black text-sm disabled:opacity-50 hover:bg-blue-50/50"
                  >
                    Previous
                  </button>
                  <span className="flex items-center gap-1 flex-wrap">
                    {(() => {
                      const pages: (number | 'ellipsis')[] = [];
                      if (totalPages <= 5) {
                        for (let i = 1; i <= totalPages; i++) pages.push(i);
                      } else {
                        pages.push(1);
                        if (page > 3) pages.push('ellipsis');
                        const lo = Math.max(2, page - 1);
                        const hi = Math.min(totalPages - 1, page + 1);
                        for (let i = lo; i <= hi; i++) if (!pages.includes(i)) pages.push(i);
                        if (page < totalPages - 2) pages.push('ellipsis');
                        if (totalPages > 1) pages.push(totalPages);
                      }
                      return pages.map((pge, i) =>
                        pge === 'ellipsis' ? (
                          <span key={`e-${i}`} className="px-1.5 text-black/50">…</span>
                        ) : (
                          <button
                            key={pge}
                            type="button"
                            onClick={() => setPage(pge)}
                            className={`min-w-[2rem] py-2 px-2 rounded border text-sm ${
                              page === pge
                                ? 'bg-blue-600 text-white border-blue-600'
                                : 'border-black/20 text-black hover:bg-blue-50/50'
                            }`}
                          >
                            {pge}
                          </button>
                        )
                      );
                    })()}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page >= totalPages}
                    className="py-2 px-2.5 rounded border border-black/20 text-black text-sm disabled:opacity-50 hover:bg-blue-50/50"
                  >
                    Next
                  </button>
                  <button
                    type="button"
                    onClick={() => setPage(totalPages)}
                    disabled={page >= totalPages}
                    className="py-2 px-2.5 rounded border border-black/20 text-black text-sm disabled:opacity-50 hover:bg-blue-50/50"
                    title="Last page"
                  >
                    Last
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
