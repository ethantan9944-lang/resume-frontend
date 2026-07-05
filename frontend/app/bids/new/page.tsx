'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { isAuthenticated } from '@/lib/auth';
import api from '@/lib/api';
import Image from 'next/image';
import AppLayout from '@/components/AppLayout';
import {
  OTHER_JOB_SITE,
  formatJobSiteNote,
  fetchJobSiteSettings,
  matchJobSiteInput,
  resolveJobSiteSelection,
  saveJobSitePreferences,
} from '@/lib/job-sites';

interface PreviousBid {
  _id: string;
  jobTitle: string;
  companyName: string;
  createdAt: string;
}

function formatPreviousBidDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  });
}

const inputClassName =
  'w-full py-2.5 px-3.5 rounded-xl text-sm bg-white/5 border border-white/10 text-white placeholder:text-gray-500 focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/30 transition-colors';

const inputInlineClassName =
  'flex-1 min-w-0 basis-0 py-2.5 px-3.5 rounded-xl text-sm bg-white/5 border border-white/10 text-white placeholder:text-gray-500 focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/30 transition-colors';

const selectClassName =
  'w-full py-2.5 px-3.5 rounded-xl text-sm bg-white/5 border border-white/10 text-white focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/30 transition-colors';

const selectInlineClassName =
  'w-[120px] shrink-0 py-2.5 px-3.5 rounded-xl text-sm bg-white/5 border border-white/10 text-white focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/30 transition-colors';

function PageIllustration() {
  return (
    <div className="pointer-events-none absolute -top-10 -right-10 hidden lg:block w-64 h-64 z-30" aria-hidden>
      <Image
        src="/new-bid-illustration.png"
        alt=""
        width={256}
        height={256}
        className="w-64 h-64 object-contain"
        priority
      />
    </div>
  );
}

function DocOptionCard({
  checked,
  onChange,
  title,
  description,
  accentColor,
  icon,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  title: string;
  description: string;
  accentColor: string;
  icon: React.ReactNode;
}) {
  return (
    <label
      className="relative flex items-center gap-3 p-4 rounded-2xl border cursor-pointer transition-all duration-200 hover:border-white/15 min-h-[88px]"
      style={{
        borderColor: checked ? `${accentColor}55` : 'rgba(255,255,255,0.06)',
        backgroundColor: checked ? `${accentColor}08` : 'rgba(10,16,32,0.5)',
      }}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="sr-only"
      />
      <div
        className={`flex items-center justify-center w-5 h-5 rounded-md border shrink-0 transition-colors ${
          checked ? 'border-transparent bg-gradient-to-br from-[#0084ff] to-[#9333ea]' : 'border-white/20 bg-transparent'
        }`}
      >
        {checked && (
          <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
          </svg>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-white mb-1">{title}</p>
        <p className="text-xs text-gray-400 leading-relaxed">{description}</p>
      </div>
      <div
        className="flex items-center justify-center w-16 h-16 shrink-0 [&_svg]:w-8 [&_svg]:h-8 [&_svg]:block transition-all duration-200"
        style={
          checked
            ? {
                color: accentColor,
                filter: `drop-shadow(0 0 4px ${accentColor}) drop-shadow(0 0 10px ${accentColor}99)`,
              }
            : {
                color: '#6b7280',
                filter: 'none',
              }
        }
      >
        {icon}
      </div>
    </label>
  );
}

export default function NewBidPage() {
  const router = useRouter();
  const [jobTitle, setJobTitle] = useState('');
  const [jobSite, setJobSite] = useState('HiringCafe');
  const [otherJobSite, setOtherJobSite] = useState('');
  const [jobSiteOptions, setJobSiteOptions] = useState<string[]>(['HiringCafe', 'Indeed', OTHER_JOB_SITE]);
  const [defaultJobSite, setDefaultJobSite] = useState('HiringCafe');
  const otherJobSiteMatchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [companyName, setCompanyName] = useState('');
  const [jobRawText, setJobRawText] = useState('');
  const [generateResume, setGenerateResume] = useState(true);
  const [generateCoverLetter, setGenerateCoverLetter] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showClearanceDialog, setShowClearanceDialog] = useState(false);
  const [pendingSubmit, setPendingSubmit] = useState(false);
  const [previousBids, setPreviousBids] = useState<PreviousBid[]>([]);
  const [checkingCompany, setCheckingCompany] = useState(false);
  const [deletingBidId, setDeletingBidId] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push('/login');
    }
  }, [router]);

  useEffect(() => {
    const loadJobSites = async () => {
      try {
        const data = await fetchJobSiteSettings();
        setJobSiteOptions(data.options);
        setJobSite(data.lastJobSite);
        setDefaultJobSite(data.lastJobSite);
      } catch (err) {
        console.error('Error loading job sites:', err);
      }
    };

    void loadJobSites();
  }, []);

  useEffect(() => {
    if (jobSite !== OTHER_JOB_SITE) return;

    if (otherJobSiteMatchTimer.current) {
      clearTimeout(otherJobSiteMatchTimer.current);
    }

    otherJobSiteMatchTimer.current = setTimeout(async () => {
      const match = await matchJobSiteInput(otherJobSite);
      if (match) {
        setJobSite(match);
        setOtherJobSite('');
      }
    }, 500);

    return () => {
      if (otherJobSiteMatchTimer.current) {
        clearTimeout(otherJobSiteMatchTimer.current);
      }
    };
  }, [otherJobSite, jobSite]);

  useEffect(() => {
    const checkPreviousBids = async () => {
      if (!companyName.trim()) {
        setPreviousBids([]);
        return;
      }

      setCheckingCompany(true);
      try {
        const res = await api.get(`/bids/check-company/${encodeURIComponent(companyName.trim())}`);
        setPreviousBids(res.data || []);
      } catch (err) {
        console.error('Error checking company bids:', err);
        setPreviousBids([]);
      } finally {
        setCheckingCompany(false);
      }
    };

    const timeoutId = setTimeout(checkPreviousBids, 500);
    return () => clearTimeout(timeoutId);
  }, [companyName]);

  const handleDeletePreviousBid = async (bid: PreviousBid) => {
    const confirmed = window.confirm(
      `Delete your application for "${bid.jobTitle}" at ${bid.companyName}? This cannot be undone.`,
    );
    if (!confirmed) return;

    setDeletingBidId(bid._id);
    try {
      await api.delete(`/bids/${bid._id}`);
      setPreviousBids((prev) => prev.filter((b) => b._id !== bid._id));
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to delete application. Please try again.');
    } finally {
      setDeletingBidId(null);
    }
  };

  const resolveSelectedJobSite = () => resolveJobSiteSelection(jobSite, otherJobSite);

  const resolveFinalJobSite = async () => {
    const resolved = resolveSelectedJobSite();
    if (!resolved) {
      setError(jobSite === OTHER_JOB_SITE ? 'Please enter a job site name' : 'Please select a job site');
      return null;
    }

    if (jobSite === OTHER_JOB_SITE) {
      const match = await matchJobSiteInput(resolved);
      if (match) {
        setJobSite(match);
        setOtherJobSite('');
        return match;
      }
    }

    return resolved;
  };

  const persistJobSiteSelection = async (resolvedJobSite: string, wasOther: boolean) => {
    try {
      const data = await saveJobSitePreferences({
        lastJobSite: resolvedJobSite,
        ...(wasOther ? { addCustomSite: resolvedJobSite } : {}),
      });
      setJobSiteOptions(data.options);
      setDefaultJobSite(data.lastJobSite);
    } catch (err) {
      console.error('Error saving job site preference:', err);
    }
  };

  const handleSubmit = async (e: React.FormEvent, forceClearance: boolean = false) => {
    e.preventDefault();
    if (!companyName.trim()) {
      setError('Company name is required');
      return;
    }
    if (!jobRawText.trim()) {
      setError('Job description text is required');
      return;
    }

    const wasOther = jobSite === OTHER_JOB_SITE;
    const finalJobSite = await resolveFinalJobSite();
    if (!finalJobSite) return;

    setError('');
    setLoading(true);
    setPendingSubmit(false);

    try {
      const res = await api.post('/bids', {
        jobTitle: jobTitle.trim(),
        companyName: companyName.trim(),
        jobRawText,
        generateResume,
        generateCoverLetter,
        forceClearanceCheck: forceClearance,
        note: formatJobSiteNote(finalJobSite),
      });
      await persistJobSiteSelection(finalJobSite, wasOther);
      router.push(`/bids/${res.data._id}`);
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Failed to create bid';

      if (errorMessage === 'CLEARANCE_REQUIRED') {
        setShowClearanceDialog(true);
        setPendingSubmit(true);
        setLoading(false);
        return;
      }

      setError(errorMessage);
      if (errorMessage.includes('already applied')) {
        alert(errorMessage);
      }
    } finally {
      if (!pendingSubmit) {
        setLoading(false);
      }
    }
  };

  const handleClearanceYes = async () => {
    setShowClearanceDialog(false);
    setPendingSubmit(false);
    setLoading(true);

    const wasOther = jobSite === OTHER_JOB_SITE;
    const finalJobSite = await resolveFinalJobSite();
    if (!finalJobSite) {
      setLoading(false);
      return;
    }

    try {
      const res = await api.post('/bids', {
        jobTitle: jobTitle.trim(),
        companyName: companyName.trim(),
        jobRawText,
        generateResume,
        generateCoverLetter,
        forceClearanceCheck: true,
        note: formatJobSiteNote(finalJobSite),
      });
      await persistJobSiteSelection(finalJobSite, wasOther);
      router.push(`/bids/${res.data._id}`);
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Failed to create bid';
      setError(errorMessage);
      if (errorMessage.includes('already applied')) {
        alert(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleClearanceNo = () => {
    setShowClearanceDialog(false);
    setPendingSubmit(false);
    setCompanyName('');
    setJobTitle('');
    setJobSite(defaultJobSite);
    setOtherJobSite('');
    setJobRawText('');
    setLoading(false);
  };

  const previousBidsScrollClassName =
    'max-h-14 overflow-y-auto overflow-x-hidden overscroll-y-contain [scrollbar-width:thin] [scrollbar-color:rgba(245,158,11,0.45)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-amber-700/50 hover:[&::-webkit-scrollbar-thumb]:bg-amber-600/60';

  return (
    <AppLayout>
      <div className="flex flex-col h-full overflow-hidden px-6 py-5">
        <div className="relative mx-auto w-full max-w-5xl flex flex-col flex-1 min-h-0">
          <PageIllustration />

          <div className="relative z-10 shrink-0 mb-4 pr-60">
            <div className="flex items-center gap-3 mb-1">
              <Link
                href="/bids"
                className="flex items-center justify-center w-8 h-8 rounded-xl border border-white/[0.08] text-gray-400 hover:text-white hover:border-white/15 transition-colors"
                aria-label="Back to bids"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
                </svg>
              </Link>
              <h1 className="text-2xl font-bold text-white">New Bid</h1>
            </div>
            <p className="text-sm text-gray-400 ml-11">Create a new job bid and generate tailored documents</p>
          </div>

        {error && (
          <div className="relative z-10 shrink-0 flex items-center gap-3 px-4 py-2.5 mb-3 rounded-xl bg-red-950/60 border border-red-800/50 text-red-300 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="relative z-10 flex flex-col flex-1 min-h-0 gap-3">
          <div className="rounded-2xl border border-white/[0.06] bg-[#0a1020]/75 backdrop-blur-sm p-4 flex flex-col flex-1 min-h-0">
            <h2 className="text-base font-semibold text-white mb-3 shrink-0">Job Information</h2>

            <div className="flex flex-col flex-1 min-h-0 gap-3">
              <div className="shrink-0 flex flex-row items-start gap-3">
                <div className="flex-1 min-w-0">
                  <label className="block mb-2 text-sm font-medium text-gray-200">
                    Job Title{' '}
                    <span className="font-normal text-gray-400">(optional – AI will extract if blank)</span>
                  </label>
                  <input
                    type="text"
                    className={inputClassName}
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g. Senior Software Engineer"
                  />
                </div>

                <div
                  className={`shrink-0 ${
                    jobSite === OTHER_JOB_SITE ? 'w-[420px]' : 'w-[220px]'
                  }`}
                >
                  <label className="block mb-2 text-sm font-medium text-gray-200">Job Site</label>
                  <div className="flex items-center gap-2 w-full">
                    <select
                      className={jobSite === OTHER_JOB_SITE ? selectInlineClassName : selectClassName}
                      value={jobSite}
                      onChange={(e) => {
                        setJobSite(e.target.value);
                        if (e.target.value !== OTHER_JOB_SITE) {
                          setOtherJobSite('');
                        }
                      }}
                    >
                      {jobSiteOptions.map((site) => (
                        <option key={site} value={site} className="bg-[#0a1020] text-white">
                          {site}
                        </option>
                      ))}
                    </select>
                    {jobSite === OTHER_JOB_SITE && (
                      <input
                        type="text"
                        className={inputInlineClassName}
                        value={otherJobSite}
                        onChange={(e) => setOtherJobSite(e.target.value)}
                        placeholder="Enter job site name"
                      />
                    )}
                  </div>
                </div>
              </div>

              <div className="shrink-0">
                <label className="block mb-2 text-sm font-medium text-gray-200">
                  Company Name <span className="font-normal text-gray-400">(required)</span>
                </label>
                <input
                  type="text"
                  className={inputClassName}
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="e.g. Google, Microsoft, etc."
                  required
                />
              </div>

              {(checkingCompany || previousBids.length > 0) && (
                <div className="shrink-0">
                  {checkingCompany && (
                    <p className="text-xs text-gray-500">Checking previous applications...</p>
                  )}
                  {!checkingCompany && previousBids.length > 0 && (
                    <div className="rounded-xl bg-amber-950/40 border border-amber-800/40 overflow-hidden">
                      <p className="text-xs font-semibold text-amber-300 px-3 pt-3 pb-2 border-b border-amber-800/30">
                        You have {previousBids.length} previous application{previousBids.length > 1 ? 's' : ''} to this company:
                      </p>
                      <div className={`px-3 py-2 ${previousBidsScrollClassName}`}>
                        <div className="space-y-1 min-w-0">
                          {previousBids.map((bid) => (
                            <div
                              key={bid._id}
                              className="flex items-center justify-between gap-2 min-w-0 text-xs text-amber-200/90"
                            >
                              <span className="truncate min-w-0">
                                <span className="font-medium">{bid.jobTitle}</span> • {bid.companyName} •{' '}
                                <span className="text-amber-200/50">{formatPreviousBidDate(bid.createdAt)}</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => handleDeletePreviousBid(bid)}
                                disabled={deletingBidId === bid._id}
                                className="shrink-0 py-0.5 px-2 rounded-lg text-[10px] font-medium bg-red-950/60 text-red-300 border border-red-800/50 hover:bg-red-950 disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                {deletingBidId === bid._id ? 'Deleting…' : 'Delete'}
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-col flex-1 min-h-0">
                <label className="block mb-2 text-sm font-medium text-gray-200 shrink-0">
                  Job Description Text <span className="font-normal text-gray-400">(required)</span>
                </label>
                <div className="relative flex-1 min-h-[6rem]">
                  <textarea
                    className={`${inputClassName} absolute inset-0 h-full w-full resize-none pb-7`}
                    value={jobRawText}
                    onChange={(e) => setJobRawText(e.target.value)}
                    placeholder="Paste the full job description here..."
                    required
                  />
                  <span className="absolute bottom-2.5 right-3 text-xs text-gray-500 pointer-events-none">
                    {jobRawText.length}/5000
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/[0.06] bg-[#0a1020]/75 backdrop-blur-sm p-5 shrink-0">
            <div className="flex items-center gap-2 mb-4">
              <span className="w-2 h-2 rounded-full bg-[#a855f7] shadow-[0_0_8px_#a855f7]" />
              <h2 className="text-lg font-semibold text-white">Document Generation</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <DocOptionCard
                checked={generateResume}
                onChange={(checked) => {
                  setGenerateResume(checked);
                  if (checked) setGenerateCoverLetter(true);
                }}
                title="Generate Tailored Resume"
                description={
                  generateResume
                    ? 'AI will generate a tailored resume for this job (recommended)'
                    : 'Only parse the job posting. Use default template resume (no AI generation)'
                }
                accentColor="#a855f7"
                icon={
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.75}
                      d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
                    />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M14.25 11.25h-5.25m7.5 3h-5.25m7.5 3h-5.25" />
                  </svg>
                }
              />
              <DocOptionCard
                checked={generateCoverLetter}
                onChange={setGenerateCoverLetter}
                title="Generate Cover Letter"
                description={
                  generateResume
                    ? 'AI will draft a cover letter from tailored resume — review before sending'
                    : generateCoverLetter
                      ? 'AI draft from your default resume — review before sending (requires default resume in settings)'
                      : 'No cover letter will be generated'
                }
                accentColor="#22c55e"
                icon={
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
                  </svg>
                }
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-4 px-6 rounded-2xl text-base font-semibold text-white bg-gradient-to-r from-[#0084ff] via-[#6366f1] to-[#9333ea] shadow-[0_4px_24px_rgba(0,132,255,0.4),0_4px_32px_rgba(147,51,234,0.35)] hover:from-[#0099ff] hover:via-[#818cf8] hover:to-[#a855f7] disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2.5 shrink-0 transition-all duration-200"
            disabled={loading}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
            </svg>
            {loading ? 'Creating Bid...' : 'Create Bid'}
          </button>
        </form>

        {showClearanceDialog && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="rounded-2xl border border-white/[0.08] bg-[#0a1020]/95 backdrop-blur-xl p-6 max-w-md w-full shadow-2xl">
              <h2 className="text-xl font-semibold text-white mb-3">Clearance Check Required</h2>
              <p className="text-gray-400 mb-6">
                This job requires clearance check, do you want to continue?
              </p>
              <div className="flex gap-3 justify-end">
                <button
                  type="button"
                  onClick={handleClearanceNo}
                  className="py-2.5 px-5 rounded-xl text-sm font-medium text-gray-300 border border-white/10 hover:bg-white/[0.04] transition-colors"
                >
                  No
                </button>
                <button
                  type="button"
                  onClick={handleClearanceYes}
                  className="py-2.5 px-5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#0084ff] to-[#9333ea] hover:from-[#0099ff] hover:to-[#a855f7] transition-all"
                >
                  Yes
                </button>
              </div>
            </div>
          </div>
        )}
        </div>
      </div>
    </AppLayout>
  );
}
