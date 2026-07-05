'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { isAuthenticated } from '@/lib/auth';
import api from '@/lib/api';
import Link from 'next/link';
import AppLayout from '@/components/AppLayout';
import { BID_STATUS_LABELS, type BidStatus } from '@/lib/bids';

const inputClassName =
  'w-full py-2.5 px-3.5 rounded-xl text-sm bg-white/5 border border-white/10 text-white placeholder:text-gray-500 focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/30 transition-colors [color-scheme:dark]';

const labelClassName = 'block mb-2 text-sm font-medium text-gray-200';

function getStatusBadgeClass(status?: string): string {
  switch (status) {
    case 'interviewing':
      return 'bg-blue-950/60 text-blue-300 border border-blue-800/40';
    case 'got_response':
      return 'bg-green-950/60 text-green-300 border border-green-800/40';
    case 'completed':
      return 'bg-emerald-950/60 text-emerald-300 border border-emerald-800/40';
    case 'rejected':
      return 'bg-red-950/60 text-red-300 border border-red-800/40';
    default:
      return 'bg-amber-950/60 text-amber-300 border border-amber-800/40';
  }
}

function getAtsBadgeClass(score: number): string {
  if (score >= 90) return 'bg-emerald-600 text-white';
  if (score >= 70) return 'bg-amber-600 text-white';
  return 'bg-red-600 text-white';
}

interface Bid {
  _id: string;
  jobTitle?: string;
  companyName?: string;
  companyId?: any;
  userId?: {
    _id: string;
    email: string;
  };
  jobParsedJson?: any;
  atsScore?: number;
  responded: boolean;
  status?: BidStatus | string;
  createdAt: string;
}

interface BidsResponse {
  bids: Bid[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  inProgressTotal?: number;
}

const UNDO_DELAY_MS = 5000;

export default function BidsPage() {
  const router = useRouter();
  const [bidsData, setBidsData] = useState<BidsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    role: '',
    company: '',
    country: '',
    jobTitle: '',
    jobDescription: '',
    user: '',
    dateFrom: '',
    dateTo: '',
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [userName, setUserName] = useState<string>('');
  const [inProgressOnly, setInProgressOnly] = useState(false);
  const [pendingDeletes, setPendingDeletes] = useState<
    Array<{ bid: Bid; index: number; expiresAt: number }>
  >([]);
  const [now, setNow] = useState(Date.now());
  const pendingDeletesRef = useRef<Map<string, { bid: Bid; index: number }>>(new Map());
  const deleteTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push('/login');
      return;
    }

    loadBids();
    loadUserSettings();
  }, [router, currentPage, filters, inProgressOnly]);

  useEffect(() => {
    return () => {
      deleteTimersRef.current.forEach((timer) => clearTimeout(timer));
      deleteTimersRef.current.clear();
    };
  }, []);

  useEffect(() => {
    if (pendingDeletes.length === 0) return;

    const interval = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(interval);
  }, [pendingDeletes.length]);

  const getUndoSecondsLeft = (expiresAt: number) =>
    Math.max(0, Math.ceil((expiresAt - now) / 1000));

  const getBidLabel = (bid: Bid) =>
    bid.jobParsedJson?.jobTitle || bid.jobTitle || 'Untitled Job';

  const loadUserSettings = async () => {
    try {
      const res = await api.get('/users/settings');
      const firstName = res.data.firstName || '';
      const lastName = res.data.lastName || '';
      if (firstName && lastName) {
        setUserName(`${firstName} ${lastName}`);
      } else if (firstName) {
        setUserName(firstName);
      } else if (lastName) {
        setUserName(lastName);
      } else {
        setUserName('Resume');
      }
    } catch (err) {
      // Fallback to default if settings can't be loaded
      setUserName('Resume');
    }
  };

  // Helper function to convert user's local date string (YYYY-MM-DD) to UTC date range
  // Converts from user's browser timezone to UTC (server time)
  // Example: User in GMT+8 selects Dec 6
  //   - Dec 6 00:00 GMT+8 = Dec 5 16:00 UTC → UTC date: 2024-12-05
  //   - Dec 6 23:59 GMT+8 = Dec 6 15:59 UTC → UTC date: 2024-12-06
  const convertLocalDateToUTCRange = (dateString: string): { dateFrom: string; dateTo: string } => {
    // Parse date string as user's local date (browser timezone)
    const [year, month, day] = dateString.split('-').map(Number);
    
    // Create dates at start and end of day in USER'S BROWSER TIMEZONE
    // new Date(year, month, day, hour, minute, second) creates date in browser's local timezone
    // This ensures conversion works regardless of server timezone
    const localStart = new Date(year, month - 1, day, 0, 0, 0, 0);
    const localEnd = new Date(year, month - 1, day, 23, 59, 59, 999);
    
    // Convert to UTC dates (server time)
    // Get UTC date components - these represent which UTC calendar days contain the user's local day
    const formatUTCDate = (date: Date): string => {
      const y = date.getUTCFullYear();
      const m = String(date.getUTCMonth() + 1).padStart(2, '0');
      const d = String(date.getUTCDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    };
    
    const utcStartDate = formatUTCDate(localStart);
    const utcEndDate = formatUTCDate(localEnd);
    
    // Return UTC date range for server filtering
    // Backend will query from dateFrom 00:00 UTC to dateTo 23:59 UTC
    // This correctly covers the entire user's local day
    return {
      dateFrom: utcStartDate,
      dateTo: utcEndDate,
    };
  };

  const loadBids = async () => {
    try {
      const params: any = {
        page: currentPage,
        limit: 20,
      };

      if (filters.role) params.role = filters.role;
      if (filters.company) params.company = filters.company;
      if (filters.country) params.country = filters.country;
      if (filters.jobTitle) params.jobTitle = filters.jobTitle;
      if (filters.jobDescription) params.jobDescription = filters.jobDescription;
      if (filters.user) params.user = filters.user;
      if (inProgressOnly) params.inProgress = 'true';
      
      // Convert local date strings to UTC date ranges
      // Since backend interprets dates as midnight UTC, we need to account for timezone offsets
      // If local day starts after midnight UTC (e.g., EST Dec 4 00:00 = UTC Dec 4 05:00),
      // we need to send the previous UTC date so backend query covers the correct range
      if (filters.dateFrom) {
        const [year, month, day] = filters.dateFrom.split('-').map(Number);
        const localStart = new Date(year, month - 1, day, 0, 0, 0, 0);
        // Get UTC date and time
        const utcDate = new Date(localStart.getTime());
        const utcYear = utcDate.getUTCFullYear();
        const utcMonth = utcDate.getUTCMonth();
        const utcDay = utcDate.getUTCDate();
        const utcHour = utcDate.getUTCHours();
        
        // If local day starts after midnight UTC (hour > 0), use previous UTC date
        // This ensures backend query (from midnight UTC) covers the local day start
        const dateToSend = utcHour > 0 
          ? new Date(Date.UTC(utcYear, utcMonth, utcDay - 1))
          : new Date(Date.UTC(utcYear, utcMonth, utcDay));
        
        params.dateFrom = `${dateToSend.getUTCFullYear()}-${String(dateToSend.getUTCMonth() + 1).padStart(2, '0')}-${String(dateToSend.getUTCDate()).padStart(2, '0')}`;
      }
      if (filters.dateTo) {
        const [year, month, day] = filters.dateTo.split('-').map(Number);
        const localEnd = new Date(year, month - 1, day, 23, 59, 59, 999);
        // Get UTC date that contains the end of local day
        const utcYear = localEnd.getUTCFullYear();
        const utcMonth = String(localEnd.getUTCMonth() + 1).padStart(2, '0');
        const utcDay = String(localEnd.getUTCDate()).padStart(2, '0');
        params.dateTo = `${utcYear}-${utcMonth}-${utcDay}`;
      }

      const res = await api.get('/bids', { params });
      setBidsData(res.data);
    } catch (err) {
      // Handle error silently
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setCurrentPage(1);
  };

  const clearFilters = () => {
    setFilters({
      role: '',
      company: '',
      country: '',
      jobTitle: '',
      jobDescription: '',
      user: '',
      dateFrom: '',
      dateTo: '',
    });
    setCurrentPage(1);
  };

  const executeDelete = async (bidId: string, restore?: { bid: Bid; index: number }) => {
    try {
      await api.delete(`/bids/${bidId}`);
      setBidsData((prev) => {
        if (!prev) return prev;
        return { ...prev, total: Math.max(0, prev.total - 1) };
      });
      if (pendingDeletesRef.current.size === 0) {
        await loadBids();
      }
    } catch (err: any) {
      console.error('Delete failed:', err);
      if (restore) {
        setBidsData((prev) => {
          if (!prev) return prev;
          const bids = [...prev.bids];
          bids.splice(Math.min(restore.index, bids.length), 0, restore.bid);
          return { ...prev, bids };
        });
      } else {
        await loadBids();
      }
      alert(err.response?.data?.message || 'Failed to delete bid. Please try again.');
    }
  };

  const finalizePendingDelete = (bidId: string) => {
    const timer = deleteTimersRef.current.get(bidId);
    if (timer) {
      clearTimeout(timer);
      deleteTimersRef.current.delete(bidId);
    }

    const pending = pendingDeletesRef.current.get(bidId);
    pendingDeletesRef.current.delete(bidId);
    setPendingDeletes((prev) => prev.filter((item) => item.bid._id !== bidId));

    if (pending) {
      void executeDelete(bidId, pending);
    }
  };

  const handleDelete = (bidId: string) => {
    if (!bidsData || pendingDeletesRef.current.has(bidId)) return;

    const index = bidsData.bids.findIndex((b) => b._id === bidId);
    if (index === -1) return;

    const bid = bidsData.bids[index];
    const expiresAt = Date.now() + UNDO_DELAY_MS;

    setBidsData((prev) => {
      if (!prev) return prev;
      return { ...prev, bids: prev.bids.filter((b) => b._id !== bidId) };
    });

    pendingDeletesRef.current.set(bidId, { bid, index });
    setPendingDeletes((prev) => [...prev, { bid, index, expiresAt }]);

    const timer = setTimeout(() => finalizePendingDelete(bidId), UNDO_DELAY_MS);
    deleteTimersRef.current.set(bidId, timer);
  };

  const handleUndoDelete = (bidId: string) => {
    const timer = deleteTimersRef.current.get(bidId);
    if (timer) {
      clearTimeout(timer);
      deleteTimersRef.current.delete(bidId);
    }

    const pending = pendingDeletesRef.current.get(bidId);
    if (!pending) return;

    pendingDeletesRef.current.delete(bidId);
    setPendingDeletes((prev) => prev.filter((item) => item.bid._id !== bidId));

    setBidsData((prev) => {
      if (!prev) return prev;
      const bids = [...prev.bids];
      bids.splice(Math.min(pending.index, bids.length), 0, pending.bid);
      return { ...prev, bids };
    });
  };

  const getFilename = (jobTitle?: string, extension: string = 'docx') => {
    const role = jobTitle || 'Resume';
    const cleanRole = role.replace(/[^\w\s-]/g, '').trim();
    const name = userName || 'Resume';
    return `${name} - ${cleanRole}.${extension}`;
  };

  const downloadResume = async (url: string, jobTitle?: string) => {
    try {
      const response = await api.get(`/files/download?path=${encodeURIComponent(url)}`, {
        responseType: 'blob',
      });

      const blob = response.data;
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = getFilename(jobTitle, 'docx');
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(downloadUrl);
      document.body.removeChild(a);
    } catch (err: any) {
      console.error('Download failed:', err);
      alert(err.response?.data?.message || 'Failed to download resume. Please try again.');
    }
  };

  if (loading) {
    return (
      <AppLayout>
        <div className="flex justify-center items-center min-h-[200px] px-6 py-5">
          <p className="text-sm text-gray-400">Loading...</p>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="px-6 py-5">
        <div className="flex justify-between items-start mb-6">
          <div>
            <h1 className="m-0 text-3xl font-bold text-white">Bids</h1>
            <p className="mt-1 text-sm text-gray-400">Manage and track all your submitted bids</p>
          </div>
          <Link
            href="/bids/new"
            className="inline-flex items-center gap-2 py-2.5 px-5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#0084ff] to-[#9333ea] shadow-[0_4px_16px_rgba(99,102,241,0.35)] hover:opacity-95 transition-opacity shrink-0"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            New Bid
          </Link>
        </div>

        <div className="rounded-2xl border border-white/[0.06] bg-[#0a1020]/75 backdrop-blur-sm p-5 mb-4">
          <h2 className="m-0 mb-4 flex items-center gap-2 text-base font-semibold text-white">
            <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Filters
          </h2>
          <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
                <div>
                  <label className={labelClassName}>Role</label>
                  <input
                    type="text"
                    className={inputClassName}
                    value={filters.role}
                    onChange={(e) => handleFilterChange('role', e.target.value)}
                    placeholder="Filter by role..."
                  />
                </div>
                <div>
                  <label className={labelClassName}>Company</label>
                  <input
                    type="text"
                    className={inputClassName}
                    value={filters.company}
                    onChange={(e) => handleFilterChange('company', e.target.value)}
                    placeholder="Filter by company..."
                  />
                </div>
                <div>
                  <label className={labelClassName}>Country</label>
                  <input
                    type="text"
                    className={inputClassName}
                    value={filters.country}
                    onChange={(e) => handleFilterChange('country', e.target.value)}
                    placeholder="Filter by country..."
                  />
                </div>
                <div>
                  <label className={labelClassName}>Job Title</label>
                  <input
                    type="text"
                    className={inputClassName}
                    value={filters.jobTitle}
                    onChange={(e) => handleFilterChange('jobTitle', e.target.value)}
                    placeholder="Filter by job title..."
                  />
                </div>
                <div>
                  <label className={labelClassName}>Job Description</label>
                  <input
                    type="text"
                    className={inputClassName}
                    value={filters.jobDescription}
                    onChange={(e) => handleFilterChange('jobDescription', e.target.value)}
                    placeholder="Filter by description..."
                  />
                </div>
                <div>
                  <label className={labelClassName}>User (Email)</label>
                  <input
                    type="text"
                    className={inputClassName}
                    value={filters.user}
                    onChange={(e) => handleFilterChange('user', e.target.value)}
                    placeholder="Filter by user email..."
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
                <div>
                  <label className={labelClassName}>Date From</label>
                  <input
                    type="date"
                    className={inputClassName}
                    value={filters.dateFrom}
                    onChange={(e) => handleFilterChange('dateFrom', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelClassName}>Date To</label>
                  <input
                    type="date"
                    className={inputClassName}
                    value={filters.dateTo}
                    onChange={(e) => handleFilterChange('dateTo', e.target.value)}
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="button"
                    className="text-sm font-medium text-[#6366f1] hover:text-[#818cf8] transition-colors"
                    onClick={clearFilters}
                  >
                    Clear Filters
                  </button>
                </div>
              </div>
            </div>
        </div>

        {bidsData && (bidsData.inProgressTotal ?? 0) > 0 && !inProgressOnly && (
          <button
            type="button"
            onClick={() => { setInProgressOnly(true); setCurrentPage(1); }}
            className="w-full mb-4 py-3 px-4 rounded-xl border border-blue-500/30 bg-blue-950/40 text-left text-sm font-medium text-blue-300 hover:bg-blue-950/60 transition-colors"
          >
            You have {bidsData.inProgressTotal} application{(bidsData.inProgressTotal ?? 0) !== 1 ? 's' : ''} in progress — click to view
          </button>
        )}
        {inProgressOnly && (
          <div className="mb-4 flex items-center gap-2">
            <span className="text-sm font-medium text-blue-300">Showing only applications in progress</span>
            <button
              type="button"
              onClick={() => { setInProgressOnly(false); setCurrentPage(1); }}
              className="py-1.5 px-3 rounded-lg text-sm font-medium border border-white/10 text-gray-300 hover:bg-white/[0.04] transition-colors"
            >
              Show all
            </button>
          </div>
        )}

        {bidsData && (
          <p className="mb-4 text-sm text-gray-400">
            Showing {bidsData.bids.length} of {bidsData.total} bids
          </p>
        )}

        {!bidsData || bidsData.bids.length === 0 ? (
          <div className="rounded-2xl border border-white/[0.06] bg-[#0a1020]/75 backdrop-blur-sm p-5 mb-4">
            <p className="m-0 text-sm text-gray-400">
              {inProgressOnly ? 'No applications in progress. ' : 'No bids found. '}
              {inProgressOnly ? (
                <button type="button" onClick={() => { setInProgressOnly(false); setCurrentPage(1); }} className="text-[#818cf8] hover:underline">Show all</button>
              ) : (
                <Link href="/bids/new" className="text-[#818cf8] no-underline hover:underline">Create your first bid</Link>
              )}
            </p>
          </div>
        ) : (
          <>
            <div className="rounded-2xl border border-white/[0.06] bg-[#0a1020]/75 backdrop-blur-sm mb-4 overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.06]">
                    <th className="py-3.5 px-4 text-left text-xs font-medium uppercase tracking-wider text-gray-500">#</th>
                    <th className="py-3.5 px-4 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Role</th>
                    <th className="py-3.5 px-4 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Company</th>
                    <th className="py-3.5 px-4 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Country</th>
                    <th className="py-3.5 px-4 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Status</th>
                    <th className="py-3.5 px-4 text-left text-xs font-medium uppercase tracking-wider text-gray-500">ATS Score</th>
                    <th className="py-3.5 px-4 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Submitted At</th>
                    <th className="py-3.5 px-4 text-center text-xs font-medium uppercase tracking-wider text-gray-500">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {bidsData.bids.map((bid, index) => {
                    const rowNumber = (currentPage - 1) * bidsData.limit + index + 1;
                    return (
                      <tr key={bid._id} className="border-b border-white/[0.04] hover:bg-white/[0.02] transition-colors">
                        <td className="py-4 px-4 text-sm text-gray-300">{rowNumber}</td>
                        <td className="py-4 px-4 text-sm">
                          <Link href={`/bids/${bid._id}`} className="text-[#a78bfa] no-underline hover:text-[#c4b5fd] transition-colors">
                            {bid.jobParsedJson?.jobTitle || bid.jobTitle || 'Untitled Job'}
                          </Link>
                        </td>
                        <td className="py-4 px-4 text-sm text-gray-300">{bid.companyName || bid.jobParsedJson?.companyName || 'N/A'}</td>
                        <td className="py-4 px-4 text-sm text-gray-300">{bid.jobParsedJson?.country || 'N/A'}</td>
                        <td className="py-4 px-4 text-sm">
                          <span className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-medium ${getStatusBadgeClass(bid.status)}`}>
                            {BID_STATUS_LABELS[bid.status as BidStatus] ?? (bid.responded ? 'Got response' : 'Pending')}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-sm">
                          {bid.atsScore !== undefined ? (
                            <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${getAtsBadgeClass(bid.atsScore)}`}>
                              {Math.round(bid.atsScore)}%
                            </span>
                          ) : (
                            <span className="text-gray-500 text-xs">N/A</span>
                          )}
                        </td>
                        <td className="py-4 px-4 text-sm text-gray-300">
                          {new Date(bid.createdAt).toLocaleDateString(undefined, {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                            timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                          })}
                        </td>
                        <td className="py-4 px-4 text-center">
                          <button
                            type="button"
                            onClick={() => handleDelete(bid._id)}
                            className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-gray-400 hover:text-red-400 hover:bg-red-950/30 transition-colors"
                            title="Delete bid"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {bidsData && bidsData.totalPages >= 1 && (
              <div className="flex justify-center items-center gap-3 mt-6 pb-4">
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 py-2 px-4 rounded-xl text-sm font-medium text-gray-300 border border-white/10 bg-white/[0.03] hover:bg-white/[0.06] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                  Previous
                </button>
                <span className="text-sm text-gray-400 min-w-[100px] text-center">
                  Page {currentPage} of {bidsData.totalPages}
                </span>
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 py-2 px-4 rounded-xl text-sm font-medium text-gray-300 border border-white/10 bg-white/[0.03] hover:bg-white/[0.06] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  onClick={() => setCurrentPage((p) => Math.min(bidsData.totalPages, p + 1))}
                  disabled={currentPage === bidsData.totalPages}
                >
                  Next
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            )}
          </>
        )}

        {pendingDeletes.length > 0 && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 w-full max-w-lg px-4">
            {pendingDeletes.map((pending) => (
              <div
                key={pending.bid._id}
                role="status"
                className="flex items-center justify-between gap-3 py-3 px-4 rounded-xl border border-white/10 bg-[#0a1020]/95 backdrop-blur-xl shadow-2xl"
              >
                <span className="text-sm text-gray-200 truncate min-w-0">
                  Deleted &ldquo;{getBidLabel(pending.bid)}&rdquo;
                </span>
                <button
                  type="button"
                  onClick={() => handleUndoDelete(pending.bid._id)}
                  className="shrink-0 py-1.5 px-3 rounded-lg text-sm font-medium text-[#a78bfa] border border-purple-500/30 bg-purple-950/40 hover:bg-purple-950/60 transition-colors"
                >
                  Undo ({getUndoSecondsLeft(pending.expiresAt)}s)
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
