'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { isAuthenticated, getCurrentUser, isAdmin } from '@/lib/auth';
import api from '@/lib/api';
import Nav from '@/components/Nav';

interface UserReport {
  userId: string;
  email: string;
  firstName?: string;
  lastName?: string;
  dailyCounts: { [date: string]: number };
  total: number;
}

interface WeeklyReport {
  dates: string[];
  userData: UserReport[];
}

export default function ReportPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [report, setReport] = useState<WeeklyReport | null>(null);
  const [error, setError] = useState('');
  const [weekOffset, setWeekOffset] = useState(0); // 0 = current week, -1 = previous week, 1 = next week

  // Get week dates based on offset (Monday to Sunday) - exactly 7 days
  const getWeekDates = (offset: number = 0): { dateFrom: string; dateTo: string; monday: Date; sunday: Date } => {
    const now = new Date();
    const daysToMonday = now.getDay() === 0 ? 6 : now.getDay() - 1;
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysToMonday + offset * 7, 0, 0, 0, 0);
    const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6, 23, 59, 59, 999);
    return {
      dateFrom: monday.toISOString(),
      dateTo: sunday.toISOString(),
      monday,
      sunday,
    };
  };

  const loadReport = async (offset: number) => {
    setLoading(true);
    setError('');
    try {
      const { dateFrom, dateTo } = getWeekDates(offset);
      const response = await api.get('/bids/report/weekly', {
        params: { dateFrom, dateTo },
      });
      setReport(response.data);
    } catch (err: any) {
      setError('Failed to load report data. Please try again.');
      console.error('Error loading report:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const checkAuth = async () => {
      if (!isAuthenticated()) {
        router.push('/login');
        return;
      }

      const currentUser = await getCurrentUser();
      if (!currentUser || !isAdmin(currentUser)) {
        router.push('/dashboard');
        return;
      }

      setUser(currentUser);
      setLoading(false);
    };

    checkAuth();
  }, [router]);

  useEffect(() => {
    if (user) {
      loadReport(weekOffset);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weekOffset, user]);

  const formatDate = (dateStr: string): string => {
    const date = new Date(dateStr + 'T00:00:00.000Z');
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const dayName = days[date.getUTCDay()];
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    const day = String(date.getUTCDate()).padStart(2, '0');
    return `${dayName}, ${month}/${day}`;
  };

  const getUserDisplayName = (user: UserReport): string => {
    if (user.firstName && user.lastName) {
      return `${user.firstName} ${user.lastName}`;
    }
    return user.email;
  };

  const handlePreviousWeek = () => {
    setWeekOffset(weekOffset - 1);
  };

  const handleNextWeek = () => {
    setWeekOffset(weekOffset + 1);
  };

  const handleCurrentWeek = () => {
    setWeekOffset(0);
  };

  const getWeekRangeText = (): string => {
    const { monday, sunday } = getWeekDates(weekOffset);
    const fmt = (d: Date) =>
      `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
    return `${fmt(monday)} - ${fmt(sunday)}`;
  };

  if (loading) {
    return (
      <div>
        <Nav />
        <div className="max-w-[1400px] mx-auto px-8 pt-8">
          <div className="flex justify-center items-center min-h-[200px] text-lg text-blue-600">Loading...</div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Nav />
      <div className="max-w-[1400px] mx-auto px-8 pt-8">
        <div className="flex justify-between items-center mb-6 flex-wrap gap-4">
          <h1 className="text-3xl font-semibold text-black m-0">Report</h1>
          <div className="flex items-center gap-3">
            <button
              onClick={handlePreviousWeek}
              className="py-2 px-4 rounded text-sm font-medium transition-all duration-200 uppercase tracking-wider bg-white text-black border border-black/12 shadow-sm hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <button
              onClick={handleCurrentWeek}
              className="py-2 px-4 rounded text-sm font-medium transition-all duration-200 uppercase tracking-wider bg-blue-600 text-white shadow-md hover:bg-blue-700"
            >
              Current Week
            </button>
            <button
              onClick={handleNextWeek}
              className="py-2 px-4 rounded text-sm font-medium transition-all duration-200 uppercase tracking-wider bg-white text-black border border-black/12 shadow-sm hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
            <div className="ml-4 text-sm font-medium text-black">
              {getWeekRangeText()}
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
                    User
                  </th>
                  {report.dates.map((date) => (
                    <th
                      key={date}
                      className="text-center py-3 px-4 font-semibold text-black text-sm border-r border-black/8 min-w-[120px]"
                    >
                      {formatDate(date)}
                    </th>
                  ))}
                  <th className="text-center py-3 px-4 font-semibold text-black text-sm bg-blue-50 border-r border-black/8 min-w-[100px]">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody>
                {report.userData.map((user, index) => (
                  <tr
                    key={user.userId}
                    className={`border-b border-black/8 ${
                      index % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'
                    }`}
                  >
                    <td className="py-3 px-4 text-sm text-black sticky left-0 bg-inherit z-10 border-r border-black/8 font-medium">
                      {getUserDisplayName(user)}
                    </td>
                    {report.dates.map((date) => (
                      <td
                        key={date}
                        className="py-3 px-4 text-center text-sm text-black border-r border-black/8"
                      >
                        {user.dailyCounts[date] || 0}
                      </td>
                    ))}
                    <td className="py-3 px-4 text-center text-sm text-black font-semibold bg-blue-50 border-r border-black/8">
                      {user.total || 0}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
