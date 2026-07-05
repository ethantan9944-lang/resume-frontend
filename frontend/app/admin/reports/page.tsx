'use client';

import { useEffect, useRef, useState } from 'react';
import { DayPicker } from 'react-day-picker';
import { addDays, format, parseISO } from 'date-fns';
import 'react-day-picker/style.css';
import api from '@/lib/api';

const REPORT_STATUS_OPTIONS = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'got_response', label: 'Got response' },
  { value: 'interviewing', label: 'Interviewing' },
  { value: 'completed', label: 'Completed' },
  { value: 'rejected', label: 'Rejected' },
] as const;

const STATUS_COLUMNS = [
  { key: 'pending', label: 'Pending' },
  { key: 'got_response', label: 'Got response' },
  { key: 'interviewing', label: 'Interviewing' },
  { key: 'completed', label: 'Completed' },
  { key: 'rejected', label: 'Rejected' },
] as const;

interface UserReport {
  userId: string;
  email: string;
  firstName?: string;
  lastName?: string;
  total: number;
  statusCounts: Record<string, number>;
}

interface WeeklyReport {
  dates: string[];
  userData: UserReport[];
}

function getWeekDates(offset: number = 0): { dateFrom: string; dateTo: string } {
  const now = new Date();
  const currentDay = now.getDay();
  const daysToMonday = currentDay === 0 ? 6 : currentDay - 1;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysToMonday + offset * 7, 0, 0, 0, 0);
  const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6, 23, 59, 59, 999);
  return { dateFrom: monday.toISOString(), dateTo: sunday.toISOString() };
}

function shiftIsoByDays(iso: string, n: number): string {
  const d = parseISO(iso);
  const shifted = addDays(d, n);
  // Preserve start-of-day vs end-of-day by keeping the time component
  return shifted.toISOString();
}

export default function AdminReportsPage() {
  const [report, setReport] = useState<WeeklyReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dateFrom, setDateFrom] = useState(() => getWeekDates(0).dateFrom);
  const [dateTo, setDateTo] = useState(() => getWeekDates(0).dateTo);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);

  const loadReport = async (from: string, to: string, status: string) => {
    setLoading(true);
    setError('');
    try {
      const params: Record<string, string> = { dateFrom: from, dateTo: to };
      if (status) params.status = status;
      const res = await api.get('/bids/report/weekly', { params });
      setReport(res.data);
    } catch (err: any) {
      setError('Failed to load report data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport(dateFrom, dateTo, statusFilter);
  }, [dateFrom, dateTo, statusFilter]);

  const getUserName = (user: UserReport): string => {
    const first = (user.firstName ?? '').trim();
    const last = (user.lastName ?? '').trim();
    if (first && last) return `${first} ${last}`;
    if (first) return first;
    if (last) return last;
    return '—';
  };

  const rangeLabel = `${format(parseISO(dateFrom), 'MM/dd')} – ${format(parseISO(dateTo), 'MM/dd')}`;

  const handleRangeSelect = (range: { from?: Date; to?: Date } | undefined) => {
    if (!range?.from) return;
    const from = range.from;
    const to = range.to ?? range.from;
    setDateFrom(new Date(from.getFullYear(), from.getMonth(), from.getDate(), 0, 0, 0, 0).toISOString());
    setDateTo(new Date(to.getFullYear(), to.getMonth(), to.getDate(), 23, 59, 59, 999).toISOString());
    if (range.from && range.to) setPickerOpen(false);
  };

  if (loading && !report) {
    return (
      <div>
        <h1 className="text-2xl font-bold text-black mb-6">Reports</h1>
        <div className="flex justify-center items-center min-h-[200px] text-black/60">Loading...</div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6 flex-wrap gap-4">
        <h1 className="text-2xl font-bold text-black m-0">Reports</h1>
        <div className="flex items-center gap-3 flex-wrap">
          <label className="flex items-center gap-2 text-sm font-medium text-black">
            <span className="text-black/70">Filter by status</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="py-2 px-3 border border-black/20 rounded text-sm font-medium bg-white text-black focus:outline-none focus:border-blue-600 focus:border-2 transition-all duration-200 min-w-[140px] cursor-pointer"
            >
              {REPORT_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value || 'all'} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={() => {
              setDateFrom((d) => shiftIsoByDays(d, -7));
              setDateTo((d) => shiftIsoByDays(d, -7));
            }}
            className="py-2 px-4 rounded text-sm font-medium uppercase tracking-wider bg-white text-black border border-black/12 shadow-sm hover:bg-blue-50/50 disabled:opacity-50"
          >
            Previous
          </button>
          <button
            type="button"
            onClick={() => {
              const { dateFrom: from, dateTo: to } = getWeekDates(0);
              setDateFrom(from);
              setDateTo(to);
            }}
            className="py-2 px-4 rounded text-sm font-medium uppercase tracking-wider bg-blue-600 text-white shadow-md hover:bg-blue-700"
          >
            Current Week
          </button>
          <button
            type="button"
            onClick={() => {
              setDateFrom((d) => shiftIsoByDays(d, 7));
              setDateTo((d) => shiftIsoByDays(d, 7));
            }}
            className="py-2 px-4 rounded text-sm font-medium uppercase tracking-wider bg-white text-black border border-black/12 shadow-sm hover:bg-blue-50/50 disabled:opacity-50"
          >
            Next
          </button>
          <div className="ml-4 relative" ref={pickerRef}>
            <button
              type="button"
              onClick={() => setPickerOpen((o) => !o)}
              className="py-2 px-3 rounded text-sm font-medium bg-white text-black border border-black/20 shadow-sm hover:bg-blue-50/50 focus:outline-none focus:border-blue-600 min-w-[140px] flex items-center justify-center gap-2"
              aria-expanded={pickerOpen}
              aria-haspopup="dialog"
            >
              <span>{rangeLabel}</span>
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </button>
            {pickerOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  aria-hidden
                  onClick={() => setPickerOpen(false)}
                />
                <div className="absolute top-full left-0 z-20 mt-1 bg-white border border-black/12 rounded-lg shadow-lg p-3">
                  <DayPicker
                    mode="range"
                    selected={{ from: dateFrom ? parseISO(dateFrom) : undefined, to: dateTo ? parseISO(dateTo) : undefined }}
                    onSelect={handleRangeSelect}
                    max={61}
                    numberOfMonths={2}
                    defaultMonth={dateFrom ? parseISO(dateFrom) : new Date()}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded mb-6 border-l-4 font-medium bg-yellow-100 border-yellow-400 text-black">
          {error}
        </div>
      )}

      {report && (
        <div className="bg-white rounded-lg border border-black/8 shadow-sm overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-black/8">
                <th className="text-left py-3 px-4 font-semibold text-black text-sm sticky left-0 bg-gray-50 z-10 border-r border-black/8">
                  Name
                </th>
                <th className="text-left py-3 px-4 font-semibold text-black text-sm bg-gray-50 border-r border-black/8">
                  Email
                </th>
                <th className="text-center py-3 px-4 font-semibold text-black text-sm bg-blue-50 border-r border-black/8 min-w-[100px]">
                  Bids count
                </th>
                {STATUS_COLUMNS.map(({ key, label }) => (
                  <th
                    key={key}
                    className="text-center py-3 px-4 font-semibold text-black text-sm border-r border-black/8 min-w-[90px]"
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {report.userData.length === 0 ? (
                <tr>
                  <td colSpan={STATUS_COLUMNS.length + 3} className="py-8 px-4 text-center text-black/60">
                    No data for the selected range.
                  </td>
                </tr>
              ) : (
                report.userData.map((user, index) => (
                  <tr
                    key={user.userId}
                    className={`border-b border-black/8 ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}
                  >
                    <td className="py-3 px-4 text-sm text-black sticky left-0 bg-inherit z-10 border-r border-black/8 font-medium">
                      {getUserName(user)}
                    </td>
                    <td className="py-3 px-4 text-sm text-black border-r border-black/8 font-medium">
                      {user.email}
                    </td>
                    <td className="py-3 px-4 text-center text-sm text-black font-semibold bg-blue-50/50 border-r border-black/8">
                      {user.total ?? 0}
                    </td>
                    {STATUS_COLUMNS.map(({ key }) => (
                      <td
                        key={key}
                        className="py-3 px-4 text-center text-sm text-black border-r border-black/8"
                      >
                        {user.statusCounts?.[key] ?? 0}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
            {report.userData.length > 0 && (
              <tfoot>
                <tr className="bg-gray-100 border-t-2 border-black/12 font-semibold">
                  <td className="py-3 px-4 text-sm text-black sticky left-0 bg-gray-100 z-10 border-r border-black/8">
                    Total
                  </td>
                  <td className="py-3 px-4 text-sm text-black/60 border-r border-black/8">—</td>
                  <td className="py-3 px-4 text-center text-sm text-black bg-blue-50/70 border-r border-black/8">
                    {report.userData.reduce((s, u) => s + (u.total ?? 0), 0)}
                  </td>
                  {STATUS_COLUMNS.map(({ key }) => (
                    <td key={key} className="py-3 px-4 text-center text-sm text-black border-r border-black/8">
                      {report.userData.reduce((s, u) => s + (u.statusCounts?.[key] ?? 0), 0)}
                    </td>
                  ))}
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      )}
    </div>
  );
}
