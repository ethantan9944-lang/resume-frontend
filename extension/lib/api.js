import { getSettings, saveSettings } from './storage.js';

export const SESSION_EXPIRED_MESSAGE = 'Your session expired. Please sign in again.';

export class SessionExpiredError extends Error {
  constructor(message = SESSION_EXPIRED_MESSAGE) {
    super(message);
    this.name = 'SessionExpiredError';
  }
}

let unauthorizedHandler = null;
let clearingSession = false;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = typeof handler === 'function' ? handler : null;
}

export function isSessionExpiredError(error) {
  return error instanceof SessionExpiredError || error?.name === 'SessionExpiredError';
}

async function clearAuthSession() {
  if (clearingSession) return;
  clearingSession = true;
  try {
    await saveSettings({ token: '', userEmail: '', profileInitials: '' });
    unauthorizedHandler?.();
    if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
      chrome.runtime.sendMessage({ type: 'SESSION_EXPIRED' }).catch(() => {});
    }
  } finally {
    setTimeout(() => {
      clearingSession = false;
    }, 500);
  }
}

async function rejectIfUnauthorized(response) {
  if (response.status !== 401) return;
  await clearAuthSession();
  throw new SessionExpiredError();
}

function apiBase() {
  return getSettings().then(({ apiUrl }) => apiUrl.replace(/\/$/, ''));
}

function authHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/json',
  };
}

export async function loginWithCredentials(email, password) {
  const base = await apiBase();
  const response = await fetch(`${base}/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ email, password }),
  });

  if (!response.ok) {
    let message = 'Login failed';
    try {
      const body = await response.json();
      message = body.message || message;
    } catch {
      /* ignore */
    }
    throw new Error(message);
  }

  return response.json();
}

export async function fetchUserProfile() {
  const { token } = await getSettings();
  if (!token) return null;

  const base = await apiBase();
  const response = await fetch(`${base}/users/settings`, {
    headers: authHeaders(token),
  });

  if (!response.ok) {
    await rejectIfUnauthorized(response);
    throw new Error(`Failed to load profile (${response.status})`);
  }

  return response.json();
}

export async function fetchJobSiteSettings() {
  const { token } = await getSettings();
  if (!token) {
    return { options: ['HiringCafe', 'Indeed', 'Other'], lastJobSite: 'HiringCafe' };
  }

  const base = await apiBase();
  const response = await fetch(`${base}/users/settings/job-sites`, {
    headers: authHeaders(token),
  });

  if (!response.ok) {
    await rejectIfUnauthorized(response);
    throw new Error(`Job site settings error ${response.status}`);
  }

  return response.json();
}

export async function saveJobSitePreferences({ lastJobSite, addCustomSite }) {
  const { token } = await getSettings();
  if (!token) {
    throw new Error('Please log in first');
  }

  const base = await apiBase();
  const response = await fetch(`${base}/users/settings/job-sites`, {
    method: 'POST',
    headers: {
      ...authHeaders(token),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      ...(lastJobSite ? { lastJobSite } : {}),
      ...(addCustomSite ? { addCustomSite } : {}),
    }),
  });

  if (!response.ok) {
    await rejectIfUnauthorized(response);
    throw new Error(`Failed to save job site settings (${response.status})`);
  }

  return response.json();
}

export async function matchJobSiteInput(input) {
  const trimmed = String(input || '').trim();
  if (trimmed.length < 2) return null;

  const { token } = await getSettings();
  if (!token) return null;

  const base = await apiBase();
  const response = await fetch(`${base}/users/settings/job-sites/match`, {
    method: 'POST',
    headers: {
      ...authHeaders(token),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ input: trimmed }),
  });

  if (!response.ok) {
    await rejectIfUnauthorized(response);
    return null;
  }

  const body = await response.json();
  return body?.match || null;
}

export function initialsFromProfile(profile) {
  const first = profile?.firstName?.trim();
  const last = profile?.lastName?.trim();
  if (first && last) return `${first[0]}${last[0]}`.toUpperCase();
  if (first) return first.slice(0, 2).toUpperCase();
  const email = profile?.email || '';
  const local = email.split('@')[0] || '';
  return local.slice(0, 2).toUpperCase() || '??';
}

function normalizeCompanyBid(bid) {
  const userEmail =
    (typeof bid.userId === 'object' && bid.userId?.email) || bid.userEmail || '';
  return {
    _id: bid._id,
    jobTitle: bid.jobTitle || bid.jobParsedJson?.jobTitle || 'Unknown Position',
    companyName: bid.companyName || bid.jobParsedJson?.companyName || '',
    userEmail,
    createdAt: bid.createdAt,
  };
}

export async function fetchBidsByCompany(companyName) {
  const trimmed = companyName.trim();
  if (!trimmed) return [];

  const { token } = await getSettings();
  if (!token) return [];

  const base = await apiBase();
  const limit = 100;
  let page = 1;
  let totalPages = 1;
  const allBids = [];

  while (page <= totalPages) {
    const params = new URLSearchParams({
      company: trimmed,
      page: String(page),
      limit: String(limit),
    });
    const response = await fetch(`${base}/bids?${params}`, {
      headers: authHeaders(token),
    });

    if (!response.ok) {
      await rejectIfUnauthorized(response);
      throw new Error(`Company search error ${response.status}`);
    }

    const body = await response.json();
    const bids = Array.isArray(body?.bids) ? body.bids : [];
    allBids.push(...bids);
    totalPages = body?.totalPages || 1;
    page += 1;
  }

  return allBids
    .map(normalizeCompanyBid)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function deleteBid(bidId) {
  const { token } = await getSettings();
  if (!token) {
    throw new Error('Please log in first');
  }

  const base = await apiBase();
  const response = await fetch(`${base}/bids/${bidId}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });

  if (!response.ok) {
    await rejectIfUnauthorized(response);
    let body = null;
    try {
      body = await response.json();
    } catch {
      /* ignore */
    }
    throw new Error(parseApiError(body, `Failed to delete bid (${response.status})`).message);
  }
}

function parseApiError(body, fallback) {
  if (!body) return { message: fallback, code: null };
  const msg = body.message;
  if (typeof msg === 'string') {
    return { message: msg, code: msg === 'CLEARANCE_REQUIRED' ? 'CLEARANCE_REQUIRED' : null };
  }
  if (typeof msg === 'object' && msg !== null) {
    if (msg.message === 'DUPLICATE_BID') {
      return {
        message: `Already applied to ${msg.jobTitle || 'this role'} at ${msg.companyName || 'this company'}`,
        code: 'DUPLICATE_BID',
      };
    }
    if (typeof msg.message === 'string') {
      return {
        message: msg.message,
        code: msg.message === 'CLEARANCE_REQUIRED' ? 'CLEARANCE_REQUIRED' : null,
      };
    }
  }
  return { message: fallback, code: null };
}

export class BidCreateError extends Error {
  constructor(message, code) {
    super(message);
    this.name = 'BidCreateError';
    this.code = code;
  }
}

export async function parseJobPreview(jobRawText) {
  const { token } = await getSettings();
  if (!token) {
    throw new Error('Please log in first');
  }

  const base = await apiBase();
  const response = await fetch(`${base}/bids/parse-job`, {
    method: 'POST',
    headers: {
      ...authHeaders(token),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ jobRawText }),
  });

  if (!response.ok) {
    await rejectIfUnauthorized(response);
    let message = `Failed to parse job description (${response.status})`;
    try {
      const body = await response.json();
      message = body.message || message;
    } catch {
      /* ignore */
    }
    throw new Error(message);
  }

  return response.json();
}

export async function createBid({ jobTitle, companyName, jobRawText, allowDuplicate = false, forceClearanceCheck = false, note }) {
  const { token } = await getSettings();
  if (!token) {
    throw new Error('Please log in first');
  }

  const base = await apiBase();
  const response = await fetch(`${base}/bids`, {
    method: 'POST',
    headers: {
      ...authHeaders(token),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      jobTitle,
      companyName,
      jobRawText,
      generateResume: true,
      generateCoverLetter: true,
      allowDuplicate,
      forceClearanceCheck,
      ...(note ? { note } : {}),
    }),
  });

  if (!response.ok) {
    await rejectIfUnauthorized(response);
    let body = null;
    try {
      body = await response.json();
    } catch {
      /* ignore */
    }
    const { message, code } = parseApiError(body, `Failed to create bid (${response.status})`);
    throw new BidCreateError(message, code);
  }

  return response.json();
}

export function bidToApplication(bid, webAppUrl) {
  const baseWebUrl = webAppUrl.replace(/\/$/, '');
  return {
    id: bid._id,
    title: `${bid.jobParsedJson?.jobTitle || bid.jobTitle || 'Untitled Job'} at ${bid.companyName || bid.jobParsedJson?.companyName || 'Company'}`,
    status: 'complete',
    createdAt: bid.createdAt || new Date().toISOString(),
    url: `${baseWebUrl}/bids/${bid._id}`,
  };
}

export async function updateUserProfile({ firstName, lastName, resumeExperienceType }) {
  const { token } = await getSettings();
  if (!token) throw new Error('Please log in first');

  const body = {
    firstName: firstName?.trim() || undefined,
    lastName: lastName?.trim() || undefined,
  };
  if (resumeExperienceType === 1 || resumeExperienceType === 2) {
    body.resumeExperienceType = resumeExperienceType;
  }

  const base = await apiBase();
  const response = await fetch(`${base}/users/settings/profile`, {
    method: 'POST',
    headers: {
      ...authHeaders(token),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    await rejectIfUnauthorized(response);
    let message = 'Failed to update profile';
    try {
      const body = await response.json();
      message = body.message || message;
    } catch {
      /* ignore */
    }
    throw new Error(message);
  }

  return response.json();
}

export async function uploadUserResume(file, type) {
  const { token } = await getSettings();
  if (!token) throw new Error('Please log in first');

  const formData = new FormData();
  formData.append('file', file);
  formData.append('type', type);

  const base = await apiBase();
  const response = await fetch(`${base}/users/settings/resume`, {
    method: 'POST',
    headers: authHeaders(token),
    body: formData,
  });

  if (!response.ok) {
    await rejectIfUnauthorized(response);
    let message = 'Upload failed';
    try {
      const body = await response.json();
      message = body.message || message;
    } catch {
      /* ignore */
    }
    throw new Error(message);
  }

  return response.json();
}

export async function fetchBid(bidId) {
  const { token } = await getSettings();
  if (!token) throw new Error('Please log in first');

  const base = await apiBase();
  const response = await fetch(`${base}/bids/${bidId}`, {
    headers: authHeaders(token),
  });

  if (!response.ok) {
    await rejectIfUnauthorized(response);
    let message = `Failed to load bid (${response.status})`;
    try {
      const body = await response.json();
      message = body.message || message;
    } catch {
      /* ignore */
    }
    throw new Error(message);
  }

  return response.json();
}

export async function fetchBidQnA(bidId) {
  const { token } = await getSettings();
  if (!token) throw new Error('Please log in first');

  const base = await apiBase();
  const response = await fetch(`${base}/bids/${bidId}/qna`, {
    headers: authHeaders(token),
  });

  if (!response.ok) {
    await rejectIfUnauthorized(response);
    return [];
  }

  return response.json();
}

export async function generateBidQnA(bidId, question) {
  const { token } = await getSettings();
  if (!token) throw new Error('Please log in first');

  const base = await apiBase();
  const response = await fetch(`${base}/bids/${bidId}/qna`, {
    method: 'POST',
    headers: {
      ...authHeaders(token),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ question }),
  });

  if (!response.ok) {
    await rejectIfUnauthorized(response);
    let message = 'Failed to generate answer';
    try {
      const body = await response.json();
      message = body.message || message;
    } catch {
      /* ignore */
    }
    throw new Error(message);
  }

  return response.json();
}

export async function updateBidNote(bidId, note) {
  const { token } = await getSettings();
  if (!token) throw new Error('Please log in first');

  const base = await apiBase();
  const response = await fetch(`${base}/bids/${bidId}/note`, {
    method: 'PATCH',
    headers: {
      ...authHeaders(token),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ note }),
  });

  if (!response.ok) {
    await rejectIfUnauthorized(response);
    let message = 'Failed to save note';
    try {
      const body = await response.json();
      message = body.message || message;
    } catch {
      /* ignore */
    }
    throw new Error(message);
  }

  return response.json();
}

async function fetchAuthenticatedBlob(url) {
  const { token } = await getSettings();
  if (!token) throw new Error('Please log in first');

  const response = await fetch(url, { headers: authHeaders(token) });
  if (!response.ok) {
    await rejectIfUnauthorized(response);
    let message = `Download failed (${response.status})`;
    try {
      const body = await response.json();
      message = body.message || message;
    } catch {
      /* ignore */
    }
    throw new Error(message);
  }

  return response.blob();
}

export async function triggerBlobDownload(url, filename) {
  const blob = await fetchAuthenticatedBlob(url);
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(objectUrl);
}

export async function downloadResumeFile(resumePath, filename, format = 'docx') {
  const base = await apiBase();
  const params = new URLSearchParams({ path: resumePath });
  if (format === 'pdf') params.set('format', 'pdf');
  await triggerBlobDownload(`${base}/files/download?${params}`, filename);
}

export async function downloadCoverLetterFile(text, filename, format = 'docx') {
  const base = await apiBase();
  const params = new URLSearchParams({ text, format, filename });
  await triggerBlobDownload(`${base}/files/download-cover-letter?${params}`, filename);
}
