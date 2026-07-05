'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';

interface UserRow {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
}

const ADMIN_EMAIL = 'admin@gmail.com';

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [createEmail, setCreateEmail] = useState('');
  const [createPassword, setCreatePassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get<UserRow[]>('/admin/users');
      setUsers(res.data);
    } catch (e: any) {
      setError(e.response?.data?.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createEmail.trim() || !createPassword) {
      setError('Email and password are required');
      return;
    }
    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      await api.post('/admin/users', { email: createEmail.trim(), password: createPassword });
      setSuccess('User created.');
      setCreateEmail('');
      setCreatePassword('');
      load();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create user');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string, email: string) => {
    if (email === ADMIN_EMAIL) {
      setError('Cannot delete admin user');
      return;
    }
    if (!confirm(`Delete user ${email}? This cannot be undone.`)) return;
    setDeletingId(id);
    setError('');
    setSuccess('');
    try {
      await api.delete(`/admin/users/${id}`);
      setSuccess('User deleted.');
      load();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to delete user');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-black mb-6">User Management</h1>

      <div className="bg-white rounded-lg border border-black/8 p-6 shadow-sm mb-8">
        <h2 className="text-lg font-semibold text-black mb-4">Create User</h2>
        <form onSubmit={handleCreate} className="flex flex-wrap gap-4 items-end">
          <label className="flex flex-col gap-1 text-sm font-medium text-black">
            Email
            <input
              type="email"
              value={createEmail}
              onChange={(e) => setCreateEmail(e.target.value)}
              placeholder="user@example.com"
              className="py-2 px-3 border border-black/20 rounded min-w-[220px] bg-white text-black focus:outline-none focus:border-blue-600"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-black">
            Password
            <input
              type="password"
              value={createPassword}
              onChange={(e) => setCreatePassword(e.target.value)}
              placeholder="Min 6 characters"
              minLength={6}
              className="py-2 px-3 border border-black/20 rounded min-w-[180px] bg-white text-black focus:outline-none focus:border-blue-600"
            />
          </label>
          <button
            type="submit"
            disabled={submitting}
            className="py-2 px-4 bg-blue-600 text-white rounded font-medium shadow-md hover:bg-blue-700 disabled:opacity-50"
          >
            {submitting ? 'Creating...' : 'Create User'}
          </button>
        </form>
      </div>

      {error && (
        <div className="p-4 rounded mb-4 border-l-4 font-medium bg-red-50 border-red-500 text-black">{error}</div>
      )}
      {success && (
        <div className="p-4 rounded mb-4 border-l-4 font-medium bg-green-50 border-green-500 text-black">{success}</div>
      )}

      <div className="bg-white rounded-lg border border-black/8 shadow-sm overflow-hidden">
        <h2 className="text-lg font-semibold text-black p-4 border-b border-black/8">All Users</h2>
        {loading ? (
          <div className="p-8 text-black/60 text-center">Loading...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-gray-50 border-b border-black/8">
                  <th className="py-3 px-4 font-medium text-black">Email</th>
                  <th className="py-3 px-4 font-medium text-black">Name</th>
                  <th className="py-3 px-4 font-medium text-black w-28">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b border-black/8 hover:bg-blue-50/30">
                    <td className="py-3 px-4 text-black">{u.email}</td>
                    <td className="py-3 px-4 text-black/70">
                      {[u.firstName, u.lastName].filter(Boolean).join(' ') || '—'}
                    </td>
                    <td className="py-3 px-4">
                      {u.email !== ADMIN_EMAIL ? (
                        <button
                          type="button"
                          onClick={() => handleDelete(u.id, u.email)}
                          disabled={deletingId === u.id}
                          className="text-red-600 hover:text-red-700 text-sm font-medium disabled:opacity-50"
                        >
                          {deletingId === u.id ? 'Deleting...' : 'Delete'}
                        </button>
                      ) : (
                        <span className="text-black/40 text-sm">—</span>
                      )}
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
