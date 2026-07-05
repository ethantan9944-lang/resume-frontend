'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { isAuthenticated } from '@/lib/auth';
import api from '@/lib/api';
import Link from 'next/link';
import AppLayout from '@/components/AppLayout';
import { BID_STATUSES, BID_STATUS_LABELS, type BidStatus } from '@/lib/bids';

const cardClassName =
  'gradient-card rounded-2xl bg-[#0a1020]/75 backdrop-blur-sm p-4 sm:p-5 mb-4';

const scrollAreaClassName = 'scrollbar-dark overscroll-y-contain';

type DetailAccent = 'purple' | 'blue';

const detailIconBoxClass: Record<DetailAccent, string> = {
  purple:
    'bg-purple-950/80 border border-purple-900/55 text-purple-200 shadow-[0_0_14px_rgba(88,28,135,0.25)]',
  blue: 'bg-blue-950/80 border border-blue-900/55 text-blue-200 shadow-[0_0_14px_rgba(30,58,138,0.25)]',
};

function JobDetailStatCard({
  label,
  value,
  accent,
  icon,
}: {
  label: string;
  value: React.ReactNode;
  accent: DetailAccent;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-3 sm:p-4 flex gap-3 sm:gap-4 items-start sm:items-center min-w-0 h-full w-full">
      <div
        className={`flex items-center justify-center w-11 h-11 sm:w-12 sm:h-12 rounded-xl shrink-0 ${detailIconBoxClass[accent]}`}
      >
        {icon}
      </div>
      <div className="min-w-0 flex-1 flex flex-col gap-0.5">
        <p className="text-[11px] text-gray-500 font-medium">{label}</p>
        <div className="text-sm font-semibold text-white leading-snug break-words">{value}</div>
      </div>
    </div>
  );
}

function JobDetailIcon({ children }: { children: React.ReactNode }) {
  return (
    <span className="flex items-center justify-center [&>svg]:w-5 [&>svg]:h-5 sm:[&>svg]:w-6 sm:[&>svg]:h-6">
      {children}
    </span>
  );
}

const actionGridClassName =
  'grid grid-cols-1 min-[520px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2 sm:gap-3 pt-4 sm:pt-5 border-t border-white/[0.06]';

const textareaClassName =
  'w-full px-3 py-2.5 rounded-xl text-sm bg-white/5 border border-white/10 text-white placeholder:text-gray-500 focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/30 transition-colors resize-none';

const btnPrimary =
  'inline-flex items-center justify-center gap-1.5 py-2 px-4 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#0084ff] to-[#9333ea] shadow-[0_4px_16px_rgba(99,102,241,0.25)] hover:opacity-95 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed';

const btnSecondary =
  'inline-flex items-center justify-center gap-1.5 py-2 px-4 rounded-xl text-xs font-semibold text-gray-200 bg-white/5 border border-white/10 hover:bg-white/[0.08] transition-colors disabled:opacity-50 disabled:cursor-not-allowed';

const btnDanger =
  'inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold text-red-400/90 bg-red-950/80 border border-red-900/60 hover:bg-red-950 hover:border-red-800/70 transition-colors';

type ActionIconGradient = 'purple-blue' | 'blue-cyan' | 'indigo-purple' | 'orange-red' | 'primary';

const actionIconGradientClass: Record<ActionIconGradient, string> = {
  'purple-blue': 'bg-gradient-to-br from-[#9333ea] to-[#0084ff]',
  'blue-cyan': 'bg-gradient-to-br from-[#0084ff] to-[#06b6d4]',
  'indigo-purple': 'bg-gradient-to-br from-[#6366f1] to-[#9333ea]',
  'orange-red': 'bg-gradient-to-br from-[#f97316] to-[#ef4444]',
  primary: 'bg-white/20',
};

function ActionGridButton({
  label,
  onClick,
  disabled,
  variant = 'secondary',
  iconGradient = 'purple-blue',
  icon,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary';
  iconGradient?: ActionIconGradient;
  icon: React.ReactNode;
}) {
  const variantClass =
    variant === 'primary'
      ? 'bg-gradient-to-r from-[#6366f1] via-[#0084ff] to-[#9333ea] text-white shadow-[0_4px_16px_rgba(99,102,241,0.2)] hover:opacity-95 border border-transparent'
      : 'bg-white/[0.04] border border-white/[0.08] text-white hover:bg-white/[0.07] hover:border-white/12';

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex items-center gap-2.5 sm:gap-3 w-full min-w-0 py-2.5 sm:py-3 px-3 sm:px-3.5 rounded-xl text-xs sm:text-sm font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed ${variantClass}`}
    >
      <div
        className={`flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-lg shrink-0 ${actionIconGradientClass[iconGradient]}`}
      >
        {icon}
      </div>
      <span className="text-left leading-snug min-w-0 flex-1">{label}</span>
    </button>
  );
}

function ActionIcon({ children }: { children: React.ReactNode }) {
  return (
    <span className="flex items-center justify-center w-4 h-4 text-white [&>svg]:w-4 [&>svg]:h-4">
      {children}
    </span>
  );
}

function getStatusDotClass(status: string): string {
  switch (status) {
    case 'interviewing':
      return 'bg-blue-400';
    case 'got_response':
      return 'bg-green-400';
    case 'completed':
      return 'bg-emerald-400';
    case 'rejected':
      return 'bg-red-400';
    default:
      return 'bg-amber-400';
  }
}

function StatusDropdown({
  value,
  onChange,
  className = '',
}: {
  value: string;
  onChange: (status: string) => void;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const label = BID_STATUS_LABELS[value as BidStatus] ?? value;

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, [open]);

  return (
    <div className={`relative w-full sm:w-auto ${className}`} onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center gap-2.5 py-2 pl-3 pr-2.5 rounded-xl text-sm font-medium bg-[#0d1528] border border-white/10 text-white hover:border-white/15 transition-colors w-full sm:min-w-[148px] sm:w-auto"
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className={`w-2 h-2 rounded-full shrink-0 ${getStatusDotClass(value)}`} aria-hidden />
        <span className="flex-1 text-left truncate">{label}</span>
        <svg
          className={`w-4 h-4 text-gray-400 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && (
        <div
          className="absolute left-0 right-0 sm:left-auto sm:right-0 top-full mt-1.5 z-30 sm:min-w-full rounded-xl border border-white/10 bg-[#0a1020]/95 backdrop-blur-xl shadow-xl overflow-hidden py-1"
          role="listbox"
        >
          {BID_STATUSES.map((status) => (
            <button
              key={status}
              type="button"
              role="option"
              aria-selected={status === value}
              onClick={() => {
                onChange(status);
                setOpen(false);
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm text-left text-gray-200 hover:bg-white/[0.06] transition-colors ${
                status === value ? 'bg-white/[0.04]' : ''
              }`}
            >
              <span className={`w-2 h-2 rounded-full shrink-0 ${getStatusDotClass(status)}`} aria-hidden />
              {BID_STATUS_LABELS[status]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function formatRelativeTime(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days > 1 ? 's' : ''} ago`;
}

function SectionTitle({
  icon,
  children,
  className = 'mb-4',
  titleClassName = 'text-base',
  plainIcon = false,
  plainIconClassName = sectionHeadingIconBlue,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  titleClassName?: string;
  plainIcon?: boolean;
  plainIconClassName?: string;
}) {
  return (
    <h2 className={`font-semibold text-white flex items-center gap-2.5 ${titleClassName} ${className}`}>
      {plainIcon ? (
        <span className={`flex items-center justify-center ${plainIconClassName}`}>
          {icon}
        </span>
      ) : (
        <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-blue-950/60 border border-blue-800/40 text-blue-400 shrink-0">
          {icon}
        </span>
      )}
      {children}
    </h2>
  );
}

const sectionHeadingTitleClass = 'text-lg sm:text-xl';
const sectionHeadingIcon = 'w-full h-full';
const sectionHeadingIconBlue =
  'text-blue-400 shrink-0 [&>svg]:w-5 [&>svg]:h-5 sm:[&>svg]:w-6 sm:[&>svg]:h-6';
const sectionHeadingIconPurple =
  'text-purple-400 shrink-0 [&>svg]:w-5 [&>svg]:h-5 sm:[&>svg]:w-6 sm:[&>svg]:h-6 drop-shadow-[0_0_10px_rgba(168,85,247,0.65)]';

function SectionCollapseButton({
  expanded,
  onToggle,
  label,
}: {
  expanded: boolean;
  onToggle: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="shrink-0 text-gray-400 p-1.5 rounded-lg hover:bg-white/[0.04] focus:outline-none"
      aria-expanded={expanded}
      aria-label={expanded ? `Collapse ${label}` : `Expand ${label}`}
    >
      <svg
        className={`w-4 h-4 transition-transform ${expanded ? 'rotate-180' : ''}`}
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        aria-hidden
      >
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
      </svg>
    </button>
  );
}

interface Bid {
  _id: string;
  jobTitle?: string;
  companyName?: string;
  companyId?: any;
  jobRawText?: string;
  jobParsedJson?: any;
  coverLetterText?: string;
  tailoredResumeDocxUrl?: string;
  atsScore?: number;
  matchedKeywords?: string[];
  missingKeywords?: string[];
  responded: boolean;
  status?: BidStatus | string;
  note?: string;
  createdAt: string;
}

type AssistantTab = 'qna' | 'note';

function AssistantTabBar({
  activeTab,
  onTabChange,
}: {
  activeTab: AssistantTab;
  onTabChange: (tab: AssistantTab) => void;
}) {
  const tabClass = (tab: AssistantTab) =>
    `flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all duration-200 ${
      activeTab === tab
        ? 'bg-gradient-to-r from-[#0084ff] to-[#9333ea] text-white shadow-[0_2px_8px_rgba(99,102,241,0.3)]'
        : 'text-gray-400 hover:text-white hover:bg-white/[0.04]'
    }`;

  return (
    <div className="flex gap-1 p-1 bg-white/[0.04] border border-white/[0.06] rounded-xl mb-4">
      <button type="button" onClick={() => onTabChange('qna')} className={tabClass('qna')}>
        Q&A
      </button>
      <button type="button" onClick={() => onTabChange('note')} className={tabClass('note')}>
        Note
      </button>
    </div>
  );
}

export default function BidDetailPage() {
  const router = useRouter();
  const params = useParams();
  const [bid, setBid] = useState<Bid | null>(null);
  const [loading, setLoading] = useState(true);
  const [copySuccess, setCopySuccess] = useState(false);
  const [copiedHeaderField, setCopiedHeaderField] = useState<'jobTitle' | 'company' | null>(null);
  const [userName, setUserName] = useState<string>('');
  const [isJobDescriptionExpanded, setIsJobDescriptionExpanded] = useState(false);
  const [isJobDetailsExpanded, setIsJobDetailsExpanded] = useState(true);
  const [isJobSummaryExpanded, setIsJobSummaryExpanded] = useState(false);
  const [isSkillsExpanded, setIsSkillsExpanded] = useState(true);
  const [isRequiredSkillsExpanded, setIsRequiredSkillsExpanded] = useState(false);
  const [isPreferredSkillsExpanded, setIsPreferredSkillsExpanded] = useState(false);
  const [isEducationExpanded, setIsEducationExpanded] = useState(false);
  const [jobDescriptionCopySuccess, setJobDescriptionCopySuccess] = useState(false);
  const [question, setQuestion] = useState<string>('');
  const [answer, setAnswer] = useState<string>('');
  const [selectedQnaId, setSelectedQnaId] = useState<string | null>(null);
  const [isGeneratingAnswer, setIsGeneratingAnswer] = useState(false);
  const [qnaHistory, setQnaHistory] = useState<Array<{ _id: string; question: string; answer: string; createdAt: string }>>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [showQuestionsModal, setShowQuestionsModal] = useState(false);
  const [questionInput, setQuestionInput] = useState('');
  const [questionsList, setQuestionsList] = useState<Array<{ _id: string; question: string; userName: string }>>([]);
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(false);
  const [isSubmittingQuestion, setIsSubmittingQuestion] = useState(false);
  const [copiedAnswerId, setCopiedAnswerId] = useState<string | null>(null);
  const [isRegeneratingResume, setIsRegeneratingResume] = useState(false);
  const [isRegeneratingCoverLetter, setIsRegeneratingCoverLetter] = useState(false);
  const [assistantTab, setAssistantTab] = useState<AssistantTab>('qna');
  const [noteText, setNoteText] = useState('');
  const [isSavingNote, setIsSavingNote] = useState(false);
  const [noteSaveSuccess, setNoteSaveSuccess] = useState(false);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push('/login');
      return;
    }

    loadBid();
    loadUserSettings();
  }, [router, params.id]);

  useEffect(() => {
    if (bid) {
      loadQnAHistory();
      setNoteText(bid.note ?? '');
    }
  }, [bid]);

  useEffect(() => {
    if (showQuestionsModal && bid?.companyName) {
      loadQuestions();
    }
  }, [showQuestionsModal, bid?.companyName]);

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

  const loadBid = async () => {
    try {
      const res = await api.get(`/bids/${params.id}`);
      setBid(res.data);
    } catch (err) {
      // Handle error silently
    } finally {
      setLoading(false);
    }
  };

  const loadQnAHistory = async () => {
    if (!bid) return;
    setIsLoadingHistory(true);
    try {
      const res = await api.get(`/bids/${bid._id}/qna`);
      setQnaHistory(res.data || []);
    } catch (err) {
      console.error('Failed to load Q&A history:', err);
      setQnaHistory([]);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  const updateStatus = async (status: string) => {
    if (!bid) return;
    try {
      await api.patch(`/bids/${bid._id}/status`, { status });
      await loadBid();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to update status.');
    }
  };

  const handleDelete = async () => {
    if (!bid) return;
    
    const confirmed = window.confirm(
      'Are you sure you want to delete this bid? This action cannot be undone.'
    );
    
    if (!confirmed) return;
    
    try {
      await api.delete(`/bids/${bid._id}`);
      router.push('/bids');
    } catch (err: any) {
      console.error('Delete failed:', err);
      alert(err.response?.data?.message || 'Failed to delete bid. Please try again.');
    }
  };

  const getFilename = (extension: string, suffix?: string) => {
    const role = bid?.jobTitle || bid?.jobParsedJson?.jobTitle || 'Resume';
    const cleanRole = role.replace(/[^\w\s-]/g, '').trim();
    const suffixPart = suffix ? ` - ${suffix}` : '';
    const name = userName || 'Resume';
    return `${name} - ${cleanRole}${suffixPart}.${extension}`;
  };

  const downloadResume = async () => {
    if (!bid?.tailoredResumeDocxUrl || isRegeneratingResume) return;
    try {
      const response = await api.get(`/files/download?path=${encodeURIComponent(bid.tailoredResumeDocxUrl)}`, {
        responseType: 'blob',
      });

      const blob = response.data;
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = getFilename('docx');
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(downloadUrl);
      document.body.removeChild(a);
    } catch (err: any) {
      console.error('Download failed:', err);
      alert(err.response?.data?.message || 'Failed to download resume. Please try again.');
    }
  };

  const copyTextToClipboard = async (text: string): Promise<boolean> => {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (err) {
        console.warn('Clipboard API failed, trying fallback:', err);
      }
    }

    try {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.left = '-999999px';
      textArea.style.top = '-999999px';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();

      const successful = document.execCommand('copy');
      document.body.removeChild(textArea);
      return successful;
    } catch (err) {
      console.error('Fallback copy failed:', err);
      return false;
    }
  };

  const copyHeaderField = async (text: string, field: 'jobTitle' | 'company') => {
    if (!text.trim()) return;

    const successful = await copyTextToClipboard(text);
    if (successful) {
      setCopiedHeaderField(field);
      setTimeout(() => setCopiedHeaderField(null), 2000);
    } else {
      alert(`Unable to copy ${field === 'jobTitle' ? 'job title' : 'company name'}. Please copy manually.`);
    }
  };

  const copyCoverLetter = async () => {
    if (!bid?.coverLetterText || isRegeneratingCoverLetter) return;
    
    // Try modern clipboard API first
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(bid.coverLetterText);
        setCopySuccess(true);
        setTimeout(() => setCopySuccess(false), 3000);
        return;
      } catch (err) {
        console.warn('Clipboard API failed, trying fallback:', err);
      }
    }

    // Fallback method for non-HTTPS or when clipboard API fails
    try {
      const textArea = document.createElement('textarea');
      textArea.value = bid.coverLetterText;
      textArea.style.position = 'fixed';
      textArea.style.left = '-999999px';
      textArea.style.top = '-999999px';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      
      const successful = document.execCommand('copy');
      document.body.removeChild(textArea);
      
      if (successful) {
        setCopySuccess(true);
        setTimeout(() => setCopySuccess(false), 3000);
      } else {
        throw new Error('Copy command failed');
      }
    } catch (err) {
      console.error('Fallback copy failed:', err);
      // Last resort: show text in a prompt
      alert('Unable to copy automatically. Please select and copy the text manually from the cover letter section below.');
    }
  };

  const copyJobDescription = async () => {
    if (!bid?.jobRawText) return;

    const text = bid.jobRawText;

    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        setJobDescriptionCopySuccess(true);
        setTimeout(() => setJobDescriptionCopySuccess(false), 3000);
        return;
      } catch (err) {
        console.warn('Clipboard API failed, trying fallback:', err);
      }
    }

    try {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.left = '-999999px';
      textArea.style.top = '-999999px';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();

      const successful = document.execCommand('copy');
      document.body.removeChild(textArea);

      if (successful) {
        setJobDescriptionCopySuccess(true);
        setTimeout(() => setJobDescriptionCopySuccess(false), 3000);
      } else {
        throw new Error('Copy command failed');
      }
    } catch (err) {
      console.error('Fallback copy failed:', err);
      alert('Unable to copy automatically. Please expand the section and copy the text manually.');
    }
  };

  const downloadCoverLetter = async (format: 'docx' | 'pdf') => {
    if (!bid?.coverLetterText || isRegeneratingCoverLetter) return;
    try {
      const filename = getFilename(format, 'Cover Letter');

      const response = await api.get('/files/download-cover-letter', {
        params: {
          text: bid.coverLetterText,
          format,
          filename,
        },
        responseType: 'blob',
      });

      const blob = response.data;
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(downloadUrl);
      document.body.removeChild(a);
    } catch (err: any) {
      console.error('Download failed:', err);
      alert(err.response?.data?.message || 'Failed to download cover letter. Please try again.');
    }
  };

  const handleRegenerateResume = async () => {
    if (!bid || isRegeneratingResume) return;
    setIsRegeneratingResume(true);
    try {
      const res = await api.post(`/bids/${bid._id}/regenerate-resume`);
      setBid(res.data);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to regenerate resume. Please try again.');
    } finally {
      setIsRegeneratingResume(false);
    }
  };

  const handleRegenerateCoverLetter = async () => {
    if (!bid || isRegeneratingCoverLetter) return;
    setIsRegeneratingCoverLetter(true);
    try {
      const res = await api.post(`/bids/${bid._id}/regenerate-cover-letter`);
      setBid(res.data);
    } catch (err: any) {
      alert(
        err.response?.data?.message ||
          'Failed to regenerate cover letter. Please try again.',
      );
    } finally {
      setIsRegeneratingCoverLetter(false);
    }
  };

  const handleGenerateAnswer = async () => {
    if (!question.trim() || !bid) return;
    
    setIsGeneratingAnswer(true);
    setAnswer('');
    setSelectedQnaId(null);
    
    try {
      const response = await api.post(`/bids/${bid._id}/qna`, {
        question: question.trim(),
      });
      
      setAnswer(response.data.answer || '');
      
      // Clear the question input after successful generation
      setQuestion('');
      
      // Reload Q&A history to show the new interaction
      await loadQnAHistory();
    } catch (err: any) {
      console.error('Failed to generate answer:', err);
      alert(err.response?.data?.message || 'Failed to generate answer. Please try again.');
      setAnswer('');
    } finally {
      setIsGeneratingAnswer(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleGenerateAnswer();
    }
  };

  const handleSaveNote = async () => {
    if (!bid || isSavingNote) return;

    setIsSavingNote(true);
    setNoteSaveSuccess(false);

    try {
      const res = await api.patch(`/bids/${bid._id}/note`, { note: noteText });
      setBid(res.data);
      setNoteText(res.data.note ?? '');
      setNoteSaveSuccess(true);
      setTimeout(() => setNoteSaveSuccess(false), 2000);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to save note. Please try again.');
    } finally {
      setIsSavingNote(false);
    }
  };

  const copyAnswer = async (answerText: string, answerId: string) => {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(answerText);
        setCopiedAnswerId(answerId);
        setTimeout(() => setCopiedAnswerId(null), 2000);
        return;
      } catch (err) {
        console.warn('Clipboard API failed:', err);
      }
    }

    // Fallback
    try {
      const textArea = document.createElement('textarea');
      textArea.value = answerText;
      textArea.style.position = 'fixed';
      textArea.style.left = '-999999px';
      document.body.appendChild(textArea);
      textArea.select();
      const successful = document.execCommand('copy');
      document.body.removeChild(textArea);
      if (successful) {
        setCopiedAnswerId(answerId);
        setTimeout(() => setCopiedAnswerId(null), 2000);
      }
    } catch (err) {
      alert('Unable to copy. Please select and copy manually.');
    }
  };

  const loadQuestions = async () => {
    if (!bid?.companyName) return;
    
    setIsLoadingQuestions(true);
    try {
      const res = await api.get('/questions', {
        params: { company: bid.companyName },
      });
      setQuestionsList(res.data || []);
    } catch (err) {
      console.error('Failed to load questions:', err);
      setQuestionsList([]);
    } finally {
      setIsLoadingQuestions(false);
    }
  };

  const handleQuestionSubmit = async () => {
    if (!questionInput.trim() || !bid?.companyName) return;
    
    setIsSubmittingQuestion(true);
    try {
      await api.post('/questions', {
        company: bid.companyName,
        question: questionInput.trim(),
      });
      setQuestionInput('');
      // Reload questions to show the new one
      await loadQuestions();
    } catch (err: any) {
      console.error('Failed to submit question:', err);
      alert(err.response?.data?.message || 'Failed to submit question. Please try again.');
    } finally {
      setIsSubmittingQuestion(false);
    }
  };

  const downloadResumePdf = async () => {
    if (!bid?.tailoredResumeDocxUrl || isRegeneratingResume) return;
    try {
      const response = await api.get(`/files/download?path=${encodeURIComponent(bid.tailoredResumeDocxUrl)}&format=pdf`, {
        responseType: 'blob',
      });

      const blob = response.data;
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = getFilename('pdf');
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(downloadUrl);
      document.body.removeChild(a);
    } catch (err: any) {
      console.error('PDF download failed:', err);
      const errorMessage = err.response?.data?.message || 'Failed to download PDF. Please try again.';
      alert(errorMessage);
    }
  };

  if (loading) {
    return (
      <AppLayout>
        <div className="flex justify-center items-center min-h-[200px] px-4 sm:px-6 py-4 sm:py-5">
          <p className="text-sm text-gray-400">Loading...</p>
        </div>
      </AppLayout>
    );
  }

  if (!bid) {
    return (
      <AppLayout>
        <div className="px-4 sm:px-6 py-4 sm:py-5">
          <div className={cardClassName}>
            <h1 className="text-xl font-semibold text-white mb-4">Bid not found</h1>
            <Link href="/bids" className={btnPrimary}>
              ← Back to Bids
            </Link>
          </div>
        </div>
      </AppLayout>
    );
  }

  const jobData = bid.jobParsedJson || {};
  const jobTitle = bid.jobTitle || jobData.jobTitle || 'Untitled Job';
  const companyName = bid.companyName || jobData.companyName || bid.companyId?.name || 'N/A';
  const headerCopyButtonClass =
    'block w-fit max-w-full text-left p-0 bg-transparent border-0 cursor-pointer transition-opacity hover:opacity-80 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500/50 rounded-sm';

  const resumeLabel = bid.atsScore === undefined ? 'Default' : 'Tailored';

  const experienceText =
    jobData.yearsExperienceMin && jobData.yearsExperienceMax
      ? `${jobData.yearsExperienceMin} - ${jobData.yearsExperienceMax} years`
      : jobData.yearsExperienceMin
        ? `${jobData.yearsExperienceMin}+ years`
        : jobData.yearsExperienceMax
          ? `${jobData.yearsExperienceMax} years max`
          : null;

  const salaryText =
    jobData.salaryMin && jobData.salaryMax
      ? `${jobData.salaryCurrency || 'USD'}${jobData.salaryMin.toLocaleString()} - ${jobData.salaryCurrency || 'USD'}${jobData.salaryMax.toLocaleString()}${jobData.salaryPeriod ? ` / ${jobData.salaryPeriod}` : ''}`
      : null;

  const selectedQna = selectedQnaId ? qnaHistory.find((q) => q._id === selectedQnaId) ?? null : null;
  const displayedAnswer = selectedQna?.answer ?? answer;

  return (
    <AppLayout>
      <div className="px-4 sm:px-6 py-4 sm:py-5 max-w-[1600px]">
        <Link
          href="/bids"
          className={`${btnSecondary} mb-4 text-sm w-full sm:w-auto justify-center`}
        >
          ← Back to Bids
        </Link>

        <div className="flex flex-col xl:flex-row gap-4 sm:gap-6 items-stretch xl:items-start">
          <div className="flex-1 min-w-0 w-full">

        {/* Header Card */}
        <div className={cardClassName}>
          <div className="flex flex-col lg:flex-row lg:justify-between lg:items-start gap-4 mb-4">
            <div className="flex flex-col flex-1 min-w-0 gap-2">
              <div className="flex gap-3 sm:gap-4 items-start sm:items-center">
                <div className="flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl bg-gradient-to-br from-[#9333ea] to-[#0084ff] text-white shrink-0 shadow-[0_4px_20px_rgba(99,102,241,0.35)]">
                  <svg className="w-6 h-6 sm:w-7 sm:h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20.25 7.118l-1.691-1.933A2.25 2.25 0 0016.568 4.5H7.432a2.25 2.25 0 00-1.991 1.685L3.75 7.118M4.5 7.5h15m-15 0v8.25A2.25 2.25 0 006.75 18h10.5a2.25 2.25 0 002.25-2.25V7.5m-15 0h15" />
                  </svg>
                </div>
                <div className="min-w-0 flex flex-col gap-0.5 flex-1">
                  <button
                    type="button"
                    onClick={() => copyHeaderField(jobTitle, 'jobTitle')}
                    className={`${headerCopyButtonClass} ${
                      copiedHeaderField === 'jobTitle' ? 'opacity-70' : ''
                    }`}
                    title="Click to copy job title"
                    aria-label={`Copy job title: ${jobTitle}`}
                  >
                    <span className="text-xl sm:text-2xl xl:text-3xl text-white font-bold leading-tight tracking-tight break-words">
                      {copiedHeaderField === 'jobTitle' ? 'Copied!' : jobTitle}
                    </span>
                  </button>
                  {companyName !== 'N/A' ? (
                    <button
                      type="button"
                      onClick={() => copyHeaderField(companyName, 'company')}
                      className={`${headerCopyButtonClass} ${
                        copiedHeaderField === 'company' ? 'opacity-70' : ''
                      }`}
                      title="Click to copy company name"
                      aria-label={`Copy company name: ${companyName}`}
                    >
                      <span className="text-sm sm:text-base text-[#0084ff] font-medium leading-snug break-words">
                        {copiedHeaderField === 'company' ? 'Copied!' : companyName}
                      </span>
                    </button>
                  ) : (
                    <p className="text-sm sm:text-base text-[#0084ff] font-medium leading-snug m-0 break-words">{companyName}</p>
                  )}
                </div>
              </div>
              {bid.atsScore !== undefined && (
                <span className="inline-flex w-fit ml-[3.75rem] sm:ml-[4.5rem] py-1 px-2.5 rounded-lg text-xs font-semibold bg-emerald-600/90 text-white">
                  ATS Score: {Math.round(bid.atsScore)}%
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center sm:gap-3 w-full lg:w-auto lg:shrink-0">
              <StatusDropdown
                value={bid.status ?? (bid.responded ? 'got_response' : 'pending')}
                onChange={updateStatus}
              />
              <button type="button" onClick={handleDelete} className={`${btnDanger} w-full justify-center sm:w-auto`}>
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                Delete
              </button>
            </div>
          </div>

          <div className={actionGridClassName}>
            <ActionGridButton
              label="Questions"
              iconGradient="purple-blue"
              onClick={() => setShowQuestionsModal(true)}
              icon={
                <span className="text-xl font-bold text-white leading-none select-none" aria-hidden>
                  ?
                </span>
              }
            />
            <ActionGridButton
              label={isRegeneratingResume ? 'Regenerating…' : 'Regenerate Resume'}
              iconGradient="purple-blue"
              onClick={handleRegenerateResume}
              disabled={isRegeneratingResume}
              icon={
                <ActionIcon>
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
                  </svg>
                </ActionIcon>
              }
            />
            {bid.tailoredResumeDocxUrl && (
              <>
                <ActionGridButton
                  label={`${resumeLabel} Resume (.docx)`}
                  iconGradient="blue-cyan"
                  onClick={downloadResume}
                  disabled={isRegeneratingResume}
                  icon={
                    <ActionIcon>
                      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                      </svg>
                    </ActionIcon>
                  }
                />
                <ActionGridButton
                  label={`${resumeLabel} Resume (.pdf)`}
                  iconGradient="indigo-purple"
                  onClick={downloadResumePdf}
                  disabled={isRegeneratingResume}
                  icon={
                    <ActionIcon>
                      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                      </svg>
                    </ActionIcon>
                  }
                />
              </>
            )}
            <ActionGridButton
              label={isRegeneratingCoverLetter ? 'Regenerating…' : 'Regenerate Cover Letter'}
              iconGradient="purple-blue"
              onClick={handleRegenerateCoverLetter}
              disabled={isRegeneratingCoverLetter}
              icon={
                <ActionIcon>
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
                  </svg>
                </ActionIcon>
              }
            />
            {bid.coverLetterText && (
              <>
                <ActionGridButton
                  label={copySuccess ? 'Copied!' : 'Copy Cover Letter'}
                  iconGradient="orange-red"
                  onClick={copyCoverLetter}
                  disabled={isRegeneratingCoverLetter}
                  icon={
                    <ActionIcon>
                      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                    </ActionIcon>
                  }
                />
                <ActionGridButton
                  label="Cover Letter (.docx)"
                  iconGradient="blue-cyan"
                  onClick={() => downloadCoverLetter('docx')}
                  disabled={isRegeneratingCoverLetter}
                  icon={
                    <ActionIcon>
                      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                      </svg>
                    </ActionIcon>
                  }
                />
                <ActionGridButton
                  label="Cover Letter (.pdf)"
                  iconGradient="indigo-purple"
                  onClick={() => downloadCoverLetter('pdf')}
                  disabled={isRegeneratingCoverLetter}
                  icon={
                    <ActionIcon>
                      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                      </svg>
                    </ActionIcon>
                  }
                />
              </>
            )}
          </div>
        </div>

        {/* Job Details */}
        <div className={cardClassName}>
          <div className="flex items-center gap-2 w-full mb-4">
            <button
              type="button"
              onClick={() => setIsJobDetailsExpanded(!isJobDetailsExpanded)}
              className="flex-1 flex items-center gap-2 text-left min-w-0 focus:outline-none rounded-lg"
            >
              <SectionTitle
                className="mb-0"
                titleClassName={sectionHeadingTitleClass}
                plainIcon
                icon={
                  <svg className={sectionHeadingIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                  </svg>
                }
              >
                Job Details
              </SectionTitle>
            </button>
            <SectionCollapseButton
              expanded={isJobDetailsExpanded}
              onToggle={() => setIsJobDetailsExpanded(!isJobDetailsExpanded)}
              label="job details"
            />
          </div>

          {isJobDetailsExpanded && (
              <div className="grid grid-cols-1 min-[400px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-[repeat(auto-fit,minmax(9.5rem,1fr))] gap-2 sm:gap-3 items-stretch">
                {jobData.location && (
                  <JobDetailStatCard
                    label="Location"
                    accent="purple"
                    value={jobData.location}
                    icon={
                      <JobDetailIcon>
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
                        </svg>
                      </JobDetailIcon>
                    }
                  />
                )}
                {jobData.country && (
                  <JobDetailStatCard
                    label="Country"
                    accent="blue"
                    value={jobData.country}
                    icon={
                      <JobDetailIcon>
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m12.786 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5a17.92 17.92 0 01-8.716-2.247m0 0A8.966 8.966 0 013 12c0-1.264.26-2.467.732-3.559" />
                        </svg>
                      </JobDetailIcon>
                    }
                  />
                )}
                {jobData.employmentType && (
                  <JobDetailStatCard
                    label="Employment Type"
                    accent="blue"
                    value={jobData.employmentType}
                    icon={
                      <JobDetailIcon>
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20.25 7.118l-1.691-1.933A2.25 2.25 0 0016.568 4.5H7.432a2.25 2.25 0 00-1.991 1.685L3.75 7.118M4.5 7.5h15m-15 0v8.25A2.25 2.25 0 006.75 18h10.5a2.25 2.25 0 002.25-2.25V7.5m-15 0h15" />
                        </svg>
                      </JobDetailIcon>
                    }
                  />
                )}
                {jobData.remoteType && (
                  <JobDetailStatCard
                    label="Remote Type"
                    accent="blue"
                    value={jobData.remoteType}
                    icon={
                      <JobDetailIcon>
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8.288 15.038a5.25 5.25 0 017.424 0M5.106 11.856c3.807-3.808 9.98-3.808 13.788 0M2.34 8.589c5.528-5.529 14.49-5.529 20.018 0M12 18.75h.008v.008H12v-.008z" />
                        </svg>
                      </JobDetailIcon>
                    }
                  />
                )}
                {salaryText && (
                  <JobDetailStatCard
                    label="Salary Range"
                    accent="purple"
                    value={salaryText}
                    icon={
                      <JobDetailIcon>
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </JobDetailIcon>
                    }
                  />
                )}
                {jobData.companyWebsite && (
                  <JobDetailStatCard
                    label="Website"
                    accent="blue"
                    value={
                      <a
                        href={jobData.companyWebsite}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-400 hover:text-blue-300 break-all"
                      >
                        {jobData.companyWebsite.replace(/^https?:\/\//, '')}
                      </a>
                    }
                    icon={
                      <JobDetailIcon>
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244" />
                        </svg>
                      </JobDetailIcon>
                    }
                  />
                )}
                {jobData.applicationDeadline && (
                  <JobDetailStatCard
                    label="Application Deadline"
                    accent="purple"
                    value={jobData.applicationDeadline}
                    icon={
                      <JobDetailIcon>
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
                        </svg>
                      </JobDetailIcon>
                    }
                  />
                )}
                {jobData.startDate && (
                  <JobDetailStatCard
                    label="Start Date"
                    accent="blue"
                    value={jobData.startDate}
                    icon={
                      <JobDetailIcon>
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
                        </svg>
                      </JobDetailIcon>
                    }
                  />
                )}
                {experienceText && (
                  <JobDetailStatCard
                    label="Experience Required"
                    accent="purple"
                    value={experienceText}
                    icon={
                      <JobDetailIcon>
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
                        </svg>
                      </JobDetailIcon>
                    }
                  />
                )}
              </div>
          )}
        </div>

        {/* Job Summary */}
        {jobData.descriptionSummary && (
          <div className={cardClassName}>
            <div className="flex flex-wrap items-center gap-2 w-full">
              <button
                type="button"
                onClick={() => setIsJobSummaryExpanded(!isJobSummaryExpanded)}
                className="flex-1 flex items-center gap-2 text-left min-w-[12rem] focus:outline-none rounded-lg"
              >
                <SectionTitle
                  className="mb-0"
                  titleClassName={sectionHeadingTitleClass}
                  plainIcon
                  plainIconClassName={sectionHeadingIconPurple}
                  icon={
                    <svg className={sectionHeadingIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                    </svg>
                  }
                >
                  Job Summary
                </SectionTitle>
              </button>
              <span
                className="shrink-0 py-1.5 px-3 rounded-lg text-xs font-medium opacity-0 pointer-events-none select-none"
                aria-hidden
              >
                Copy
              </span>
              <SectionCollapseButton
                expanded={isJobSummaryExpanded}
                onToggle={() => setIsJobSummaryExpanded(!isJobSummaryExpanded)}
                label="job summary"
              />
            </div>
            {isJobSummaryExpanded && (
              <div className="mt-2 pt-4 border-t border-white/[0.06]">
                <p className="leading-relaxed text-gray-300 text-sm m-0">{jobData.descriptionSummary}</p>
              </div>
            )}
          </div>
        )}

        {/* Original Job Description */}
        {bid.jobRawText && (
          <div className={cardClassName}>
            <div className="flex flex-wrap items-center gap-2 w-full">
              <button
                type="button"
                onClick={() => setIsJobDescriptionExpanded(!isJobDescriptionExpanded)}
                className="flex-1 flex items-center gap-2 text-left min-w-[12rem] focus:outline-none rounded-lg"
              >
                <SectionTitle
                  className="mb-0"
                  titleClassName={sectionHeadingTitleClass}
                  plainIcon
                  plainIconClassName={sectionHeadingIconPurple}
                  icon={
                    <svg className={sectionHeadingIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                    </svg>
                  }
                >
                  Original Job Description
                </SectionTitle>
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  void copyJobDescription();
                }}
                title="Copy job description"
                className={`shrink-0 py-1.5 px-3 rounded-lg text-xs font-medium transition-all ${jobDescriptionCopySuccess ? btnPrimary : btnSecondary}`}
              >
                {jobDescriptionCopySuccess ? 'Copied' : 'Copy'}
              </button>
              <SectionCollapseButton
                expanded={isJobDescriptionExpanded}
                onToggle={() => setIsJobDescriptionExpanded(!isJobDescriptionExpanded)}
                label="job description"
              />
            </div>
            {isJobDescriptionExpanded && (
              <div className="mt-2 pt-4 border-t border-white/[0.06]">
                <div className={`bg-white/[0.03] p-4 rounded-xl border border-white/[0.06] max-h-96 overflow-y-auto ${scrollAreaClassName}`}>
                  <p className="whitespace-pre-wrap m-0 leading-relaxed text-gray-300 text-sm">{bid.jobRawText}</p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Skills & Requirements */}
        {(jobData.requiredSkills?.length > 0 || jobData.preferredSkills?.length > 0 || jobData.techStack?.length > 0) && (
          <div className={cardClassName}>
            <div className="flex items-center gap-2 w-full mb-4">
              <button
                type="button"
                onClick={() => setIsSkillsExpanded(!isSkillsExpanded)}
                className="flex-1 flex items-center gap-2 text-left min-w-0 focus:outline-none rounded-lg"
              >
                <SectionTitle
                  className="mb-0"
                  titleClassName={sectionHeadingTitleClass}
                  plainIcon
                  icon={
                    <svg className={sectionHeadingIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
                    </svg>
                  }
                >
                  Skills & Requirements
                </SectionTitle>
              </button>
              <SectionCollapseButton
                expanded={isSkillsExpanded}
                onToggle={() => setIsSkillsExpanded(!isSkillsExpanded)}
                label="skills and requirements"
              />
            </div>
            {isSkillsExpanded && jobData.requiredSkills?.length > 0 && (
              <div className="mb-5">
                <button
                  type="button"
                  onClick={() => setIsRequiredSkillsExpanded(!isRequiredSkillsExpanded)}
                  className="flex items-center gap-2 w-full text-left mb-2.5 focus:outline-none rounded-lg hover:bg-white/[0.03] -mx-1 px-1 py-0.5"
                  aria-expanded={isRequiredSkillsExpanded}
                  aria-label={isRequiredSkillsExpanded ? 'Collapse required skills' : 'Expand required skills'}
                >
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400 m-0 flex-1">Required Skills</h3>
                  <svg
                    className={`w-3.5 h-3.5 text-gray-400 shrink-0 transition-transform ${isRequiredSkillsExpanded ? 'rotate-180' : ''}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                {isRequiredSkillsExpanded && (
                  <div className="flex flex-wrap gap-2">
                    {jobData.requiredSkills.map((skill: string, i: number) => (
                      <span key={i} className="inline-flex items-center gap-1 py-1 px-2.5 rounded-lg text-xs font-medium bg-blue-950/50 text-blue-300 border border-blue-800/40">
                        <svg className="w-3 h-3 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                        </svg>
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
            {isSkillsExpanded && jobData.preferredSkills?.length > 0 && (
              <div className="mb-5">
                <button
                  type="button"
                  onClick={() => setIsPreferredSkillsExpanded(!isPreferredSkillsExpanded)}
                  className="flex items-center gap-2 w-full text-left mb-2.5 focus:outline-none rounded-lg hover:bg-white/[0.03] -mx-1 px-1 py-0.5"
                  aria-expanded={isPreferredSkillsExpanded}
                  aria-label={isPreferredSkillsExpanded ? 'Collapse preferred skills' : 'Expand preferred skills'}
                >
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400 m-0 flex-1">Preferred Skills</h3>
                  <svg
                    className={`w-3.5 h-3.5 text-gray-400 shrink-0 transition-transform ${isPreferredSkillsExpanded ? 'rotate-180' : ''}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                {isPreferredSkillsExpanded && (
                  <div className="flex flex-wrap gap-2">
                    {jobData.preferredSkills.map((skill: string, i: number) => (
                      <span key={i} className="inline-flex items-center gap-1 py-1 px-2.5 rounded-lg text-xs font-medium bg-amber-950/40 text-amber-300 border border-amber-800/40">
                        <svg className="w-3 h-3 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                        </svg>
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
            {isSkillsExpanded && jobData.techStack?.length > 0 && (
              <div>
                <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-gray-400">Tech Stack</h3>
                <div className="flex flex-wrap gap-2">
                  {jobData.techStack.map((tech: string, i: number) => (
                    <span key={i} className="inline-block py-1 px-2.5 rounded-lg text-xs font-medium bg-purple-950/40 text-purple-300 border border-purple-800/40">
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Education Requirements */}
        {jobData.educationRequirements?.length > 0 && (
          <div className={cardClassName}>
            <div className="flex items-center gap-2 w-full mb-4">
              <button
                type="button"
                onClick={() => setIsEducationExpanded(!isEducationExpanded)}
                className="flex-1 flex items-center gap-2 text-left min-w-0 focus:outline-none rounded-lg"
              >
                <SectionTitle
                  className="mb-0"
                  titleClassName={sectionHeadingTitleClass}
                  plainIcon
                  icon={
                    <svg className={sectionHeadingIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4.26 10.147a60.438 60.438 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.636 50.636 0 00-2.658-.813A59.906 59.906 0 0112 3.493a59.903 59.903 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.717 50.717 0 0112 13.489a50.702 50.702 0 017.74-3.342" />
                    </svg>
                  }
                >
                  Education Requirements
                </SectionTitle>
              </button>
              <SectionCollapseButton
                expanded={isEducationExpanded}
                onToggle={() => setIsEducationExpanded(!isEducationExpanded)}
                label="education requirements"
              />
            </div>
            {isEducationExpanded && (
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 list-none p-0 m-0">
                {jobData.educationRequirements.map((edu: string, i: number) => (
                  <li key={i} className="flex items-start gap-2 py-2 px-3 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                    <svg className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                    </svg>
                    <span className="flex-1 leading-relaxed text-gray-300 text-sm">{edu}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Q&A Section - below main column on smaller screens */}
        <div className={`xl:hidden ${cardClassName}`}>
          <SectionTitle
            icon={
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
              </svg>
            }
          >
            Q&A Assistant
          </SectionTitle>

          <AssistantTabBar activeTab={assistantTab} onTabChange={setAssistantTab} />

          {assistantTab === 'qna' ? (
            <>
              <p className="text-xs text-gray-400 mb-4">
                Ask questions that companies might ask. Get answers based on your resume and this job description.
              </p>
              <div className="mb-4 flex flex-col gap-2">
                <textarea
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  onKeyDown={handleKeyPress}
                  placeholder="Enter your question here... (Ctrl/Cmd + Enter)"
                  className={textareaClassName}
                  rows={3}
                  disabled={isGeneratingAnswer}
                />
                <button
                  type="button"
                  onClick={handleGenerateAnswer}
                  disabled={!question.trim() || isGeneratingAnswer}
                  className={`${btnPrimary} py-2.5 ${!question.trim() || isGeneratingAnswer ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  {isGeneratingAnswer ? 'Generating…' : 'Send Question'}
                </button>
              </div>
              {displayedAnswer && (
                <div className="mt-4 pt-4 border-t border-white/[0.06]">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                      {selectedQna ? 'Answer' : 'Latest Answer'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => copyAnswer(displayedAnswer, selectedQna?._id ?? 'current')}
                      className={btnSecondary}
                    >
                      {copiedAnswerId === (selectedQna?._id ?? 'current') ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                  {selectedQna && (
                    <p className="text-xs text-gray-500 mb-2 leading-snug">{selectedQna.question}</p>
                  )}
                  <div className={`bg-blue-950/30 p-4 rounded-xl border border-blue-800/30 leading-relaxed text-gray-300 text-sm max-h-48 overflow-y-auto ${scrollAreaClassName}`}>
                    <p className="whitespace-pre-wrap m-0">{displayedAnswer}</p>
                  </div>
                </div>
              )}
              {qnaHistory.length > 0 && (
                <div className="mt-6 pt-6 border-t border-white/[0.06] space-y-3">
                  <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">History</h3>
                  {qnaHistory.map((qna) => (
                    <button
                      key={qna._id}
                      type="button"
                      onClick={() => setSelectedQnaId(qna._id)}
                      className={`w-full text-left rounded-xl p-3 border transition-colors ${
                        selectedQnaId === qna._id
                          ? 'bg-blue-950/40 border-blue-800/40'
                          : 'bg-white/[0.03] border-white/[0.06] hover:bg-white/[0.05] hover:border-white/10'
                      }`}
                    >
                      <p className="text-sm font-medium text-white mb-1">{qna.question}</p>
                      <p className="text-xs text-gray-400">{formatRelativeTime(qna.createdAt)}</p>
                    </button>
                  ))}
                </div>
              )}
              {isLoadingHistory && (
                <p className="text-center text-xs text-gray-500 py-4">Loading Q&A history…</p>
              )}
            </>
          ) : (
            <div className="flex flex-col gap-2">
              <textarea
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Write your notes here..."
                className={`${textareaClassName} min-h-[240px]`}
                disabled={isSavingNote}
              />
              <button
                type="button"
                onClick={handleSaveNote}
                disabled={isSavingNote}
                className={`${btnPrimary} py-2.5 ${isSavingNote ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                {isSavingNote ? 'Saving…' : noteSaveSuccess ? 'Saved!' : 'Save Note'}
              </button>
            </div>
          )}
        </div>

        <p className="text-[10px] text-gray-600 uppercase tracking-wider py-2">
          Created {new Date(bid.createdAt).toLocaleString(undefined, {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          })}
        </p>
          </div>

          {/* Q&A Assistant Sidebar */}
          <div className="w-full xl:w-[360px] 2xl:w-[400px] shrink-0 hidden xl:block">
            <div className="sticky top-4 sm:top-5">
              <div className={`${cardClassName} mb-0 max-h-[calc(100vh-2rem)] sm:max-h-[calc(100vh-2.5rem)] flex flex-col`}>
                <SectionTitle
                  icon={
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
                    </svg>
                  }
                >
                  Q&A Assistant
                </SectionTitle>

                <AssistantTabBar activeTab={assistantTab} onTabChange={setAssistantTab} />

                {assistantTab === 'qna' ? (
                  <div className="flex flex-col flex-1 min-h-0">
                    <p className="text-xs text-gray-400 mb-3 shrink-0">
                      Ask questions that companies might ask. Get answers based on your resume and this job.
                    </p>
                    <textarea
                      value={question}
                      onChange={(e) => setQuestion(e.target.value)}
                      onKeyDown={handleKeyPress}
                      placeholder="Enter your question here..."
                      className={`${textareaClassName} shrink-0`}
                      rows={4}
                      disabled={isGeneratingAnswer}
                    />
                    <button
                      type="button"
                      onClick={handleGenerateAnswer}
                      disabled={!question.trim() || isGeneratingAnswer}
                      className={`w-full mt-2 shrink-0 ${btnPrimary} py-2.5 ${!question.trim() || isGeneratingAnswer ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      {isGeneratingAnswer ? 'Generating…' : 'Send Question'}
                    </button>

                    {displayedAnswer && (
                      <div className="mt-4 pb-4 border-b border-white/[0.06] shrink-0">
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                            {selectedQna ? 'Answer' : 'Latest Answer'}
                          </h3>
                          <button
                            type="button"
                            onClick={() => copyAnswer(displayedAnswer, selectedQna?._id ?? 'current-sidebar')}
                            className={btnSecondary}
                          >
                            {copiedAnswerId === (selectedQna?._id ?? 'current-sidebar') ? 'Copied' : 'Copy'}
                          </button>
                        </div>
                        {selectedQna && (
                          <p className="text-[11px] text-gray-500 mb-2 leading-snug">{selectedQna.question}</p>
                        )}
                        <div className={`bg-blue-950/30 p-3 rounded-xl border border-blue-800/30 text-xs text-gray-300 leading-relaxed max-h-28 overflow-y-auto ${scrollAreaClassName}`}>
                          <p className="whitespace-pre-wrap m-0">{displayedAnswer}</p>
                        </div>
                      </div>
                    )}

                    <div className="flex flex-col flex-1 min-h-[13rem] min-h-0 mt-3">
                      {qnaHistory.length > 0 && (
                        <h3 className="text-xs font-semibold mb-2 text-gray-400 uppercase tracking-wider shrink-0">
                          History
                        </h3>
                      )}
                      <div className={`flex-1 overflow-y-auto min-h-0 ${scrollAreaClassName} ${qnaHistory.length > 0 ? 'space-y-2' : ''}`}>
                        {qnaHistory.length > 0 &&
                          qnaHistory.slice(0, 5).map((qna) => (
                            <button
                              key={qna._id}
                              type="button"
                              onClick={() => setSelectedQnaId(qna._id)}
                              className={`w-full text-left rounded-xl p-2.5 border transition-colors ${
                                selectedQnaId === qna._id
                                  ? 'bg-blue-950/40 border-blue-800/40'
                                  : 'bg-white/[0.03] border-white/[0.06] hover:bg-white/[0.05] hover:border-white/10'
                              }`}
                            >
                              <p className="text-xs font-medium text-white leading-snug mb-1">{qna.question}</p>
                              <p className="text-[10px] text-gray-500">{formatRelativeTime(qna.createdAt)}</p>
                            </button>
                          ))}
                        {isLoadingHistory && (
                          <p className="text-center text-xs text-gray-500 py-4">Loading history…</p>
                        )}
                        {!isLoadingHistory && qnaHistory.length === 0 && !displayedAnswer && (
                          <p className="text-center text-xs text-gray-500 py-6">No Q&A history yet.</p>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2 flex-1 min-h-0 overflow-hidden">
                    <textarea
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      placeholder="Write your notes here..."
                      className={`${textareaClassName} flex-1 min-h-[320px]`}
                      disabled={isSavingNote}
                    />
                    <button
                      type="button"
                      onClick={handleSaveNote}
                      disabled={isSavingNote}
                      className={`w-full ${btnPrimary} py-2.5 ${isSavingNote ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      {isSavingNote ? 'Saving…' : noteSaveSuccess ? 'Saved!' : 'Save Note'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Questions Modal */}
      {showQuestionsModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
          <div className="rounded-t-2xl sm:rounded-2xl border border-white/[0.08] bg-[#0a1020]/95 backdrop-blur-xl shadow-2xl w-full sm:max-w-4xl max-h-[92vh] sm:max-h-[90vh] flex flex-col">
            <div className="flex justify-between items-center p-4 sm:p-5 border-b border-white/[0.06]">
              <h2 className="text-lg sm:text-xl font-semibold text-white">Questions</h2>
              <button
                type="button"
                onClick={() => setShowQuestionsModal(false)}
                className="text-gray-400 hover:text-white text-2xl leading-none p-1"
              >
                ×
              </button>
            </div>
            <div className={`flex-1 overflow-y-auto p-4 sm:p-5 ${scrollAreaClassName}`}>
              <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 mb-5">
                <input
                  type="text"
                  value={questionInput}
                  onChange={(e) => setQuestionInput(e.target.value)}
                  placeholder="Enter your question..."
                  className="flex-1 py-2.5 px-3.5 rounded-xl text-sm bg-white/5 border border-white/10 text-white placeholder:text-gray-500 focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/30"
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') handleQuestionSubmit();
                  }}
                />
                <button
                  type="button"
                  onClick={handleQuestionSubmit}
                  disabled={isSubmittingQuestion}
                  className={`${btnPrimary} py-2.5 shrink-0 w-full sm:w-auto justify-center`}
                >
                  {isSubmittingQuestion ? 'Submitting…' : 'Submit'}
                </button>
              </div>
              <div className={`rounded-xl border border-white/[0.06] overflow-x-auto ${scrollAreaClassName}`}>
                {isLoadingQuestions ? (
                  <div className="p-6 text-center text-gray-400 text-sm">Loading questions…</div>
                ) : questionsList.length === 0 ? (
                  <div className="p-6 text-center text-gray-400 text-sm">No questions yet. Be the first to ask!</div>
                ) : (
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="bg-white/[0.03] border-b border-white/[0.06]">
                        <th className="text-left py-3 px-4 font-semibold text-gray-300 text-sm">Question</th>
                        <th className="text-left py-3 px-4 font-semibold text-gray-300 text-sm">User</th>
                      </tr>
                    </thead>
                    <tbody>
                      {questionsList.map((item, index) => (
                        <tr key={item._id} className={`border-b border-white/[0.06] ${index % 2 === 0 ? 'bg-transparent' : 'bg-white/[0.02]'}`}>
                          <td className="py-3 px-4 text-sm text-gray-200">{item.question}</td>
                          <td className="py-3 px-4 text-sm text-gray-400">{item.userName}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
