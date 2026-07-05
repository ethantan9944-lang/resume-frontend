'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { isAuthenticated } from '@/lib/auth';
import api from '@/lib/api';
import AppLayout from '@/components/AppLayout';

interface Settings {
  email: string;
  firstName?: string;
  lastName?: string;
  resumeExperienceType?: number;
  templateResumeDocxUrl?: string;
  defaultResumeDocxUrl?: string;
}

const RESUME_EXPERIENCE_OPTIONS = [
  {
    value: 1,
    title: 'Option 1',
    description: 'Classic bullet list per experience placeholder.',
  },
  {
    value: 2,
    title: 'Option 2',
    description: 'Structured format: Technologies Used, Role, and Key Achievements.',
  },
] as const;

const inputClassName =
  'w-full py-2.5 px-3.5 rounded-xl text-sm bg-white/5 border border-white/10 text-white placeholder:text-gray-500 focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/30 transition-colors';

const labelClassName = 'block mb-2 text-sm font-medium text-gray-200';

const cardClassName =
  'rounded-2xl border border-white/[0.06] bg-[#0a1020]/75 backdrop-blur-sm p-5 mb-4';

const sectionIconClassName =
  'flex items-center justify-center w-10 h-10 rounded-xl bg-purple-500/20 text-purple-400 shrink-0';

function DocCardIcon() {
  return (
    <div
      className="hidden md:flex items-center justify-center w-20 h-20 rounded-2xl shrink-0 border border-[#0084ff]/40 bg-gradient-to-br from-[#0084ff]/30 via-[#0066cc]/20 to-[#004999]/25"
      style={{
        boxShadow:
          '0 0 28px rgba(0, 132, 255, 0.5), 0 0 56px rgba(0, 102, 204, 0.25), inset 0 0 24px rgba(0, 132, 255, 0.12)',
      }}
      aria-hidden
    >
      <svg className="w-10 h-10 text-[#0084ff]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.5}
          d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
        />
      </svg>
    </div>
  );
}

export default function SettingsPage() {
  const router = useRouter();
  const templateInputRef = useRef<HTMLInputElement>(null);
  const defaultInputRef = useRef<HTMLInputElement>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [resumeExperienceType, setResumeExperienceType] = useState<1 | 2>(1);
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push('/login');
      return;
    }

    loadSettings();
  }, [router]);

  const loadSettings = async () => {
    try {
      const res = await api.get('/users/settings');
      setSettings(res.data);
      setFirstName(res.data.firstName || '');
      setLastName(res.data.lastName || '');
      setResumeExperienceType(res.data.resumeExperienceType === 2 ? 2 : 1);
    } catch {
      // Handle error silently
    } finally {
      setLoading(false);
    }
  };

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setMessage('');

    try {
      await api.post('/users/settings/profile', {
        firstName: firstName.trim() || undefined,
        lastName: lastName.trim() || undefined,
        resumeExperienceType,
      });
      setMessage('Profile updated successfully!');
      await loadSettings();
    } catch (err: any) {
      setMessage(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'template' | 'default') => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(type);
    setMessage('');

    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', type);

    try {
      await api.post('/users/settings/resume', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setMessage(`${type === 'template' ? 'Template' : 'Default'} resume uploaded successfully!`);
      await loadSettings();
    } catch (err: any) {
      setMessage(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(null);
      e.target.value = '';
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
      <div className="mx-auto w-full max-w-5xl px-6 py-5">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-white mb-1">Settings</h1>
          <p className="text-sm text-gray-400">Manage your profile and application preferences</p>
        </div>

        {message && (
          <div
            className={`px-4 py-3 mb-4 rounded-xl text-sm border ${
              message.includes('success')
                ? 'bg-emerald-950/40 border-emerald-800/40 text-emerald-300'
                : 'bg-amber-950/40 border-amber-800/40 text-amber-300'
            }`}
          >
            {message}
          </div>
        )}

        <div className={cardClassName}>
          <div className="flex items-center gap-3 mb-5">
            <div className={sectionIconClassName}>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.75}
                  d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"
                />
              </svg>
            </div>
            <h2 className="text-lg font-semibold text-white">Profile Information</h2>
          </div>

          <form onSubmit={handleProfileUpdate}>
            <div className="grid grid-cols-2 gap-4 mb-5">
              <div>
                <label className={labelClassName}>First Name</label>
                <input
                  type="text"
                  className={inputClassName}
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Enter your first name"
                />
              </div>
              <div>
                <label className={labelClassName}>Last Name</label>
                <input
                  type="text"
                  className={inputClassName}
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Enter your last name"
                />
              </div>
            </div>
            <div className="mb-5">
              <label className={labelClassName}>Resume experience format</label>
              <div className="flex flex-col gap-2" role="radiogroup" aria-label="Resume experience format">
                {RESUME_EXPERIENCE_OPTIONS.map((option) => {
                  const active = resumeExperienceType === option.value;
                  return (
                    <label
                      key={option.value}
                      className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                        active
                          ? 'border-indigo-500/60 bg-indigo-500/10 shadow-[0_0_0_1px_rgba(99,102,241,0.18)]'
                          : 'border-white/10 bg-white/[0.03] hover:border-white/20'
                      }`}
                    >
                      <input
                        type="radio"
                        name="resumeExperienceType"
                        value={option.value}
                        checked={active}
                        onChange={() => setResumeExperienceType(option.value)}
                        className="mt-0.5 accent-indigo-500"
                      />
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-white">{option.title}</span>
                        <span className="block text-xs text-gray-400 mt-0.5">{option.description}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-2 py-2.5 px-5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#0084ff] to-[#9333ea] shadow-[0_4px_16px_rgba(99,102,241,0.35)] hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              {savingProfile ? 'Saving...' : 'Save Profile'}
            </button>
          </form>
        </div>

        <div className={cardClassName}>
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 mb-3 flex-wrap">
                <div className={sectionIconClassName}>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.75}
                      d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
                    />
                  </svg>
                </div>
                <h2 className="text-lg font-semibold text-white">Resume Template</h2>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider bg-blue-500/15 text-blue-300 border border-blue-500/30">
                  .DOCX
                </span>
              </div>
              <p className="text-sm text-gray-400 mb-3 leading-relaxed">
                Template with placeholders like {'{{summary}}'}, {'{{role_1}}'}, {'{{experience_1}}'}, etc. Used for
                generating tailored resumes.
              </p>
              {settings?.templateResumeDocxUrl && (
                <p className="text-sm text-emerald-400 mb-4 flex items-start gap-1.5">
                  <span className="shrink-0">✓</span>
                  <span className="break-all">
                    Uploaded: {settings.templateResumeDocxUrl.split('/').pop()}
                  </span>
                </p>
              )}
              <input
                ref={templateInputRef}
                type="file"
                accept=".docx"
                onChange={(e) => handleFileUpload(e, 'template')}
                disabled={uploading === 'template'}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => templateInputRef.current?.click()}
                disabled={uploading === 'template'}
                className="py-2.5 px-4 rounded-xl text-sm font-medium text-gray-200 border border-white/10 bg-white/[0.03] hover:bg-white/[0.06] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {uploading === 'template' ? 'Uploading...' : 'Change Template'}
              </button>
            </div>
            <DocCardIcon />
          </div>
        </div>

        <div className={cardClassName}>
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 mb-3 flex-wrap">
                <div className={sectionIconClassName}>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.75}
                      d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
                    />
                  </svg>
                </div>
                <h2 className="text-lg font-semibold text-white">Default Resume</h2>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider bg-blue-500/15 text-blue-300 border border-blue-500/30">
                  .DOCX
                </span>
              </div>
              <p className="text-sm text-gray-400 mb-3 leading-relaxed">
                Your default resume. Used when you don&apos;t generate a tailored resume but want to generate a cover
                letter.
              </p>
              {settings?.defaultResumeDocxUrl && (
                <p className="text-sm text-emerald-400 mb-4 flex items-start gap-1.5">
                  <span className="shrink-0">✓</span>
                  <span className="break-all">
                    Uploaded: {settings.defaultResumeDocxUrl.split('/').pop()}
                  </span>
                </p>
              )}
              <input
                ref={defaultInputRef}
                type="file"
                accept=".docx"
                onChange={(e) => handleFileUpload(e, 'default')}
                disabled={uploading === 'default'}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => defaultInputRef.current?.click()}
                disabled={uploading === 'default'}
                className="py-2.5 px-4 rounded-xl text-sm font-medium text-gray-200 border border-white/10 bg-white/[0.03] hover:bg-white/[0.06] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {uploading === 'default' ? 'Uploading...' : 'Change Default Resume'}
              </button>
            </div>
            <DocCardIcon />
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
