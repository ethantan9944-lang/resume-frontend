import {
  createId,
  getApplications,
  getExtensionProfile,
  getSettings,
  pushHistory,
  saveApplications,
  saveExtensionProfile,
  saveSettings,
} from '../lib/storage.js';
import {
  BidCreateError,
  createBid,
  deleteBid,
  downloadCoverLetterFile,
  downloadResumeFile,
  fetchBid,
  fetchBidQnA,
  fetchBidsByCompany,
  fetchUserProfile,
  generateBidQnA,
  initialsFromProfile,
  isSessionExpiredError,
  loginWithCredentials,
  parseJobPreview,
  SESSION_EXPIRED_MESSAGE,
  setUnauthorizedHandler,
  updateUserProfile,
  uploadUserResume,
  updateBidNote,
  bidToApplication,
} from '../lib/api.js';
import {
  buildDownloadFilename,
  isBackendBidId,
  renderDemoHtml,
  userNameFromProfile,
} from '../lib/demo-view.js';
import { renderSettingsHtml } from '../lib/settings-view.js';
import { renderLoginGateHtml } from '../lib/login-gate.js';
import {
  populateExtensionProfileForm,
  readExtensionProfileForm,
  renderExtensionProfileModalHtml,
} from '../lib/extension-profile-view.js';
import {
  getCompanyRecentBids,
  getDuplicateTitleBids,
  isWithin10Days,
} from '../lib/job-flow.js';
import {
  OTHER_JOB_SITE,
  formatJobSiteNote,
  getJobSiteSettings,
  matchJobSiteInput,
  resolveJobSiteSelection,
  saveJobSitePreferences,
} from '../lib/job-sites.js';

const UNDO_DELAY_MS = 5000;

const STATUS_LABELS = {
  pending: 'Pending',
  complete: 'Completed',
  ask: 'Needs input',
  failed: 'Failed',
};

const state = {
  applications: [],
  pendingDeletes: new Map(),
  deleteTimers: new Map(),
  statusActionsOpenId: null,
  now: Date.now(),
  deletingAskBidId: null,
  demo: {
    appId: null,
    bid: null,
    loading: false,
    error: null,
    qnaHistory: [],
    qnaAnswer: '',
    qnaQuestion: '',
    qnaGenerating: false,
    pendingQuestion: '',
    selectedQnaId: null,
    copiedAnswerId: null,
    assistantTab: 'qna',
    noteText: '',
    savingNote: false,
    noteSaveSuccess: false,
    copyCoverOk: false,
    actionsOpen: false,
    userName: 'Resume',
  },
  settingsView: {
    loading: false,
    data: null,
    firstName: '',
    lastName: '',
    resumeExperienceType: 1,
    savingProfile: false,
    uploading: null,
    message: '',
  },
  homeJobSite: {
    options: ['HiringCafe', 'Indeed', OTHER_JOB_SITE],
    lastJobSite: 'HiringCafe',
  },
  homeCompanyCheck: {
    checking: false,
    bids: [],
    deletingBidId: null,
    timer: null,
  },
  otherJobSiteMatchTimer: null,
};

const els = {
  statusList: document.getElementById('statusList'),
  statusHeader: document.getElementById('statusHeader'),
  undoStack: document.getElementById('undoStack'),
  settingsContent: document.getElementById('settingsContent'),
  profileChip: document.getElementById('profileChip'),
  profileChipIcon: document.getElementById('profileChipIcon'),
  profileChipInitials: document.getElementById('profileChipInitials'),
  accountMenu: document.getElementById('accountMenu'),
  loginModal: document.getElementById('loginModal'),
  loginForm: document.getElementById('loginForm'),
  loginError: document.getElementById('loginError'),
  homeCreateForm: document.getElementById('homeCreateForm'),
  homeLoggedInContent: document.getElementById('homeLoggedInContent'),
  homeLoginGate: document.getElementById('homeLoginGate'),
  homeCreateError: document.getElementById('homeCreateError'),
  homeCreateBtn: document.getElementById('homeCreateBtn'),
  homeJobTitleInput: document.getElementById('homeJobTitleInput'),
  homeJobSiteSelect: document.getElementById('homeJobSiteSelect'),
  homeOtherJobSiteInput: document.getElementById('homeOtherJobSiteInput'),
  homeCompanyNameInput: document.getElementById('homeCompanyNameInput'),
  homePreviousBidsWrap: document.getElementById('homePreviousBidsWrap'),
  homeJobRawTextInput: document.getElementById('homeJobRawTextInput'),
  homeJobDescTrigger: document.getElementById('homeJobDescTrigger'),
  jobDescModal: document.getElementById('jobDescModal'),
  jobDescTextarea: document.getElementById('jobDescTextarea'),
  demoContent: document.getElementById('demoContent'),
  extensionProfileModal: document.getElementById('extensionProfileModal'),
  extensionProfileForm: document.getElementById('extensionProfileForm'),
  extensionProfileMessage: document.getElementById('extensionProfileMessage'),
};

const STATUS_ICONS = {
  pending: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 6v6l3 2"/><circle cx="12" cy="12" r="9"/></svg>`,
  complete: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="white"/><path d="M8.5 12.2l2.2 2.2 4.8-5" stroke="#10b981" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  ask: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M12 18h.01"/><circle cx="12" cy="12" r="9"/></svg>`,
  failed: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9.75 9.75l4.5 4.5m0-4.5l-4.5 4.5"/><circle cx="12" cy="12" r="9"/></svg>`,
};

const CALENDAR_ICON = `<svg class="item-date-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M6.75 3v2.25M17.25 3v2.25M3 9.75h18M4.5 7.5h15a1.5 1.5 0 011.5 1.5v10.5a1.5 1.5 0 01-1.5 1.5h-15a1.5 1.5 0 01-1.5-1.5V9a1.5 1.5 0 011.5-1.5z"/></svg>`;

const CLOCK_ICON = `<svg class="item-date-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`;

const EXPAND_CHEVRON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 9l4 4 4-4M8 13l4 4 4-4"/></svg>`;

const ACTION_FINISH_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 7h12M4 12h12M4 17h8M18 7l3 3-3 3"/></svg>`;

const ACTION_DELETE_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>`;

function formatStatusDate(iso) {
  const d = new Date(iso);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}.${m}.${day}`;
}

function formatStatusTime(iso) {
  const d = new Date(iso);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function escapeHtml(v) {
  return String(v)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function updateJobDescDisplay() {
  const text = els.homeJobRawTextInput?.value.trim() || '';
  if (!els.homeJobDescTrigger) return;
  els.homeJobDescTrigger.textContent = text
    ? text.length > 72
      ? `${text.slice(0, 72)}…`
      : text
    : 'Click to enter job description…';
  els.homeJobDescTrigger.classList.toggle('has-value', Boolean(text));
}

function fillHomeFieldFromSelection(field, value) {
  const text = String(value || '').trim();
  if (!text) return;

  if (field === 'jobTitle') {
    if (els.homeJobTitleInput) {
      els.homeJobTitleInput.value = text;
      els.homeJobTitleInput.dispatchEvent(new Event('input', { bubbles: true }));
    }
    return;
  }

  if (field === 'companyName') {
    if (els.homeCompanyNameInput) {
      els.homeCompanyNameInput.value = text;
      scheduleHomeCompanyCheck(text);
    }
    return;
  }

  if (field === 'jobDescription') {
    const current = els.homeJobRawTextInput?.value?.trim() || '';
    els.homeJobRawTextInput.value = current ? `${current}\n\n${text}` : text;
    updateJobDescDisplay();
    if (els.jobDescModal?.open) {
      els.jobDescTextarea.value = els.homeJobRawTextInput.value;
    }
  }
}

async function processPendingHomeFill(payload) {
  if (!payload?.field || !payload?.value) return;

  await chrome.storage.local.remove('pendingHomeFill');
  switchView('home');
  fillHomeFieldFromSelection(payload.field, payload.value);
}

function openJobDescModal() {
  els.jobDescTextarea.value = els.homeJobRawTextInput?.value || '';
  els.jobDescModal.showModal();
  els.jobDescTextarea.focus();
}

function closeJobDescModal() {
  els.jobDescModal.close();
}

function saveJobDescFromModal() {
  const text = els.jobDescTextarea.value.trim();
  els.homeJobRawTextInput.value = text;
  updateJobDescDisplay();
  closeJobDescModal();
}

function resetHomeForm() {
  els.homeCreateForm.reset();
  els.homeJobRawTextInput.value = '';
  if (state.homeCompanyCheck.timer) {
    clearTimeout(state.homeCompanyCheck.timer);
    state.homeCompanyCheck.timer = null;
  }
  state.homeCompanyCheck.checking = false;
  state.homeCompanyCheck.bids = [];
  state.homeCompanyCheck.deletingBidId = null;
  renderHomePreviousBids();
  if (els.homeJobSiteSelect) {
    els.homeJobSiteSelect.value = state.homeJobSite.lastJobSite;
  }
  if (els.homeOtherJobSiteInput) {
    els.homeOtherJobSiteInput.value = '';
    els.homeOtherJobSiteInput.classList.add('hidden');
  }
  updateJobDescDisplay();
  toggleHomeOtherJobSiteInput();
}

async function loadHomeJobSiteSettings() {
  try {
    const data = await getJobSiteSettings();
    state.homeJobSite = {
      options: data.options,
      lastJobSite: data.lastJobSite || 'HiringCafe',
    };
    await paintHomeJobSiteOptions(state.homeJobSite.lastJobSite);
  } catch {
    await paintHomeJobSiteOptions(state.homeJobSite.lastJobSite);
  }
}

async function paintHomeJobSiteOptions(selected = state.homeJobSite.lastJobSite) {
  if (!els.homeJobSiteSelect) return;

  const options = state.homeJobSite.options;
  els.homeJobSiteSelect.innerHTML = options
    .map((site) => `<option value="${site}">${site}</option>`)
    .join('');
  els.homeJobSiteSelect.value = options.includes(selected) ? selected : state.homeJobSite.lastJobSite;
  toggleHomeOtherJobSiteInput();
}

function scheduleOtherJobSiteMatch() {
  if (state.otherJobSiteMatchTimer) {
    clearTimeout(state.otherJobSiteMatchTimer);
  }

  if (els.homeJobSiteSelect?.value !== OTHER_JOB_SITE) return;

  state.otherJobSiteMatchTimer = setTimeout(async () => {
    const input = els.homeOtherJobSiteInput?.value || '';
    const match = await matchJobSiteInput(input);
    if (match && els.homeJobSiteSelect) {
      els.homeJobSiteSelect.value = match;
      if (els.homeOtherJobSiteInput) {
        els.homeOtherJobSiteInput.value = '';
      }
      toggleHomeOtherJobSiteInput();
    }
  }, 500);
}

function toggleHomeOtherJobSiteInput() {
  if (!els.homeJobSiteSelect || !els.homeOtherJobSiteInput) return;

  const isOther = els.homeJobSiteSelect.value === OTHER_JOB_SITE;
  els.homeOtherJobSiteInput.classList.toggle('hidden', !isOther);
  if (!isOther) {
    els.homeOtherJobSiteInput.value = '';
    if (state.otherJobSiteMatchTimer) {
      clearTimeout(state.otherJobSiteMatchTimer);
      state.otherJobSiteMatchTimer = null;
    }
  }
}

function readHomeJobSiteSelection() {
  const selected = els.homeJobSiteSelect?.value || state.homeJobSite.lastJobSite;
  const otherValue = els.homeOtherJobSiteInput?.value || '';
  return resolveJobSiteSelection(selected, otherValue);
}

async function resolveFinalHomeJobSite() {
  const selected = els.homeJobSiteSelect?.value || state.homeJobSite.lastJobSite;
  const resolved = readHomeJobSiteSelection();
  if (!resolved) return null;

  if (selected === OTHER_JOB_SITE) {
    const match = await matchJobSiteInput(resolved);
    if (match && els.homeJobSiteSelect) {
      els.homeJobSiteSelect.value = match;
      if (els.homeOtherJobSiteInput) {
        els.homeOtherJobSiteInput.value = '';
      }
      toggleHomeOtherJobSiteInput();
      return match;
    }
  }

  return resolved;
}

async function persistHomeJobSiteSelection(resolvedJobSite, wasOther) {
  try {
    const data = await saveJobSitePreferences({
      lastJobSite: resolvedJobSite,
      ...(wasOther ? { addCustomSite: resolvedJobSite } : {}),
    });
    state.homeJobSite = {
      options: data.options,
      lastJobSite: data.lastJobSite,
    };
    await paintHomeJobSiteOptions(data.lastJobSite);
  } catch (err) {
    console.error('Failed to save job site preference:', err);
  }
}

function getApplication(appId) {
  return state.applications.find((item) => item.id === appId);
}

function visibleApplications() {
  const pending = new Set(state.pendingDeletes.keys());
  return state.applications.filter((item) => !pending.has(item.id));
}

function formatBidListDate(iso) {
  return new Date(iso).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatHomePreviousBidCompactLabel(bid) {
  const parts = [bid.jobTitle || '—', bid.companyName || '—'];
  if (bid.userEmail) parts.push(bid.userEmail);
  parts.push(formatBidListDate(bid.createdAt));
  return parts.join(' • ');
}

function renderHomePreviousBids() {
  if (!els.homePreviousBidsWrap) return;

  const { checking, bids, deletingBidId } = state.homeCompanyCheck;
  if (!checking && bids.length === 0) {
    els.homePreviousBidsWrap.classList.add('hidden');
    els.homePreviousBidsWrap.innerHTML = '';
    return;
  }

  els.homePreviousBidsWrap.classList.remove('hidden');

  if (checking) {
    els.homePreviousBidsWrap.innerHTML = '<p class="home-company-checking">Checking previous applications...</p>';
    return;
  }

  els.homePreviousBidsWrap.innerHTML = `
    <div class="home-previous-bids">
      <p class="home-previous-bids-title">
        Found ${bids.length} application${bids.length > 1 ? 's' : ''} for this company:
      </p>
      <div class="home-previous-bids-compact-list scrollbar-dark">
        ${bids
          .map((bid) => {
            const deleting = deletingBidId === bid._id;
            return `
          <div class="home-previous-bids-compact-row">
            <span class="home-previous-bids-compact-text" title="${escapeHtml(formatHomePreviousBidCompactLabel(bid))}">
              <span class="home-previous-bids-compact-title">${escapeHtml(bid.jobTitle || '—')}</span>
              • ${escapeHtml(bid.companyName || '—')}
              ${bid.userEmail ? ` • <span class="home-previous-bids-compact-user">${escapeHtml(bid.userEmail)}</span>` : ''}
              • <span class="home-previous-bids-compact-date">${formatBidListDate(bid.createdAt)}</span>
            </span>
            <button
              type="button"
              class="home-previous-bid-delete home-previous-bid-delete-compact"
              data-delete-home-bid="${bid._id}"
              ${deleting ? 'disabled' : ''}
            >
              ${deleting ? 'Deleting…' : 'Delete'}
            </button>
          </div>`;
          })
          .join('')}
      </div>
    </div>`;
}

function scheduleHomeCompanyCheck(companyName) {
  if (state.homeCompanyCheck.timer) {
    clearTimeout(state.homeCompanyCheck.timer);
  }

  const trimmed = companyName.trim();
  if (!trimmed || !isLoggedIn(state._cachedSettings)) {
    state.homeCompanyCheck.checking = false;
    state.homeCompanyCheck.bids = [];
    renderHomePreviousBids();
    return;
  }

  state.homeCompanyCheck.timer = setTimeout(async () => {
    state.homeCompanyCheck.checking = true;
    renderHomePreviousBids();

    try {
      const bids = await fetchBidsByCompany(trimmed);
      if ((els.homeCompanyNameInput?.value || '').trim() !== trimmed) return;
      state.homeCompanyCheck.bids = Array.isArray(bids) ? bids : [];
    } catch {
      if ((els.homeCompanyNameInput?.value || '').trim() === trimmed) {
        state.homeCompanyCheck.bids = [];
      }
    } finally {
      if ((els.homeCompanyNameInput?.value || '').trim() === trimmed) {
        state.homeCompanyCheck.checking = false;
        renderHomePreviousBids();
      }
    }
  }, 500);
}

async function handleDeleteHomePreviousBid(bidId) {
  const bid = state.homeCompanyCheck.bids.find((item) => item._id === bidId);
  if (!bid) return;

  const confirmed = window.confirm(
    `Delete your application for "${bid.jobTitle}" at ${bid.companyName}? This cannot be undone.`,
  );
  if (!confirmed) return;

  state.homeCompanyCheck.deletingBidId = bidId;
  renderHomePreviousBids();

  try {
    await deleteBid(bidId);
    state.homeCompanyCheck.bids = state.homeCompanyCheck.bids.filter((item) => item._id !== bidId);
  } catch (err) {
    alert(err.message || 'Failed to delete application. Please try again.');
  } finally {
    state.homeCompanyCheck.deletingBidId = null;
    renderHomePreviousBids();
  }
}

function renderAskBidsList(item) {
  const bids = item.askBids || [];
  if (bids.length === 0) return '';

  return `
    <div class="home-previous-bids">
      <p class="home-previous-bids-title">
        Found ${bids.length} application${bids.length > 1 ? 's' : ''} for this company:
      </p>
      <div class="home-previous-bids-list scrollbar-dark">
        ${bids
          .map((bid) => {
            const deleting =
              state.deletingAskBidId?.appId === item.id && state.deletingAskBidId?.bidId === bid._id;
            return `
          <div class="home-previous-bid-row">
            <div class="home-previous-bid-body">
              <div class="home-previous-bid-details">
                <div class="home-previous-bid-field">
                  <span class="home-previous-bid-label">Job title</span>
                  <span class="home-previous-bid-value">${escapeHtml(bid.jobTitle || '—')}</span>
                </div>
                <div class="home-previous-bid-field">
                  <span class="home-previous-bid-label">Company</span>
                  <span class="home-previous-bid-value">${escapeHtml(bid.companyName || '—')}</span>
                </div>
                <div class="home-previous-bid-field">
                  <span class="home-previous-bid-label">Applied</span>
                  <span class="home-previous-bid-value home-previous-bid-date">${formatBidListDate(bid.createdAt)}</span>
                </div>
              </div>
            </div>
            ${
              item.askBids?.length
                ? `<button type="button" class="home-previous-bid-delete" data-delete-ask-bid="${bid._id}" data-app-id="${item.id}" ${deleting ? 'disabled' : ''}>
                    ${deleting ? 'Deleting…' : 'Delete'}
                  </button>`
                : ''
            }
          </div>`;
          })
          .join('')}
      </div>
    </div>`;
}

function renderAskPanel(item) {
  if (item.status !== 'ask') return '';

  const actions =
    item.askType === 'company_recent' || item.askType === 'clearance'
      ? `
    <div class="status-ask-actions">
      <button type="button" class="primary-btn status-ask-continue" data-continue-app="${item.id}">Continue</button>
      <button type="button" class="secondary-btn status-ask-cancel" data-cancel-app="${item.id}">Cancel</button>
    </div>`
      : item.askType === 'duplicate_title'
        ? `
    <p class="status-ask-hint">Delete the prior application to continue.</p>
    <div class="status-ask-actions status-ask-actions-end">
      <button type="button" class="secondary-btn status-ask-cancel" data-cancel-app="${item.id}">Cancel</button>
    </div>`
        : '';

  return `
    <div class="status-ask-panel">
      <p class="status-ask-message">${escapeHtml(item.message || '')}</p>
      ${renderAskBidsList(item)}
      ${actions}
    </div>`;
}

function renderFailedPanel(item) {
  if (item.status !== 'failed') return '';
  const message = item.message;
  const showRetry = item.manualApply === true;
  if (!message && !showRetry) return '';
  return `
    <div class="status-failed-panel">
      ${message ? `<p class="status-failed-message">${escapeHtml(message)}</p>` : ''}
      ${showRetry ? `<button type="button" class="primary-btn status-retry-btn" data-retry-app="${item.id}">Retry</button>` : ''}
    </div>`;
}

function renderPendingPanel(item) {
  if (item.status !== 'pending' || !item.message) return '';
  return `<p class="status-pending-hint">${escapeHtml(item.message)}</p>`;
}

function renderItemToggleBtn(item, actionsOpen) {
  return `
    <button type="button" class="item-toggle-btn" data-toggle-actions="${item.id}" title="More actions" aria-label="More actions" aria-expanded="${actionsOpen ? 'true' : 'false'}">
      ${EXPAND_CHEVRON}
    </button>`;
}

function renderItemDateRow(createdAt) {
  return `
    <div class="item-date-row">
      ${CALENDAR_ICON}
      <span class="item-date">${formatStatusDate(createdAt)}</span>
      <span class="item-date-separator" aria-hidden="true">|</span>
      ${CLOCK_ICON}
      <span class="item-date">${formatStatusTime(createdAt)}</span>
    </div>`;
}

function renderScheduleItem(item) {
  const status = item.status || 'pending';
  const statusLabel = STATUS_LABELS[status] || status;
  const iconClass = `item-icon item-icon-${status}`;
  const iconHtml = STATUS_ICONS[status] || STATUS_ICONS.pending;
  const isExpanded = status === 'ask' || status === 'failed' || status === 'pending';
  const titleHtml = `<span class="item-title ${isExpanded ? 'item-title-expanded' : ''}" title="${escapeHtml(item.title)}">${escapeHtml(item.title)}</span>`;
  const actionsOpen = state.statusActionsOpenId === item.id;
  const statusLineHtml = `
    <div class="item-status-line status-badge status-${status}">
      <span class="item-status-dot item-status-dot-${status}" aria-hidden="true"></span>
      ${escapeHtml(statusLabel)}
    </div>`;
  const articleClass = [
    'schedule-item',
    isExpanded ? 'schedule-item-expanded' : '',
    actionsOpen ? 'schedule-item-actions-open' : '',
    status === 'complete' ? 'schedule-item-open-demo' : '',
  ]
    .filter(Boolean)
    .join(' ');

  if (isExpanded) {
    return `
      <article class="${articleClass}" data-id="${item.id}"${status === 'complete' ? ` data-open-demo="${item.id}"` : ''}>
        <div class="schedule-item-header">
          <div class="${iconClass}">${iconHtml}</div>
          <div class="item-head-text">
            ${titleHtml}
            ${statusLineHtml}
          </div>
          ${renderItemToggleBtn(item, actionsOpen)}
        </div>
        <div class="schedule-item-detail">
          ${renderItemDateRow(item.createdAt)}
          ${renderPendingPanel(item)}
          ${renderAskPanel(item)}
          ${renderFailedPanel(item)}
        </div>
        ${renderStatusActionLinks(item)}
      </article>`;
  }

  return `
    <article class="${articleClass}" data-id="${item.id}"${status === 'complete' ? ` data-open-demo="${item.id}"` : ''}>
      <div class="schedule-item-main">
        <div class="${iconClass}">${iconHtml}</div>
        <div class="item-body">
          ${titleHtml}
          ${statusLineHtml}
          ${renderItemDateRow(item.createdAt)}
        </div>
        ${renderItemToggleBtn(item, actionsOpen)}
      </div>
      ${renderStatusActionLinks(item)}
    </article>`;
}

function renderStatusActionLinks(item) {
  if (state.statusActionsOpenId !== item.id) return '';

  return `
    <div class="item-action-bar">
      <button type="button" class="item-action-chip item-action-chip-finish" data-finish-id="${item.id}">
        ${ACTION_FINISH_ICON}
        <span>Finish</span>
      </button>
      <span class="item-action-divider" aria-hidden="true"></span>
      <button type="button" class="item-action-chip item-action-chip-delete" data-delete-id="${item.id}">
        ${ACTION_DELETE_ICON}
        <span>Delete</span>
      </button>
    </div>`;
}

function renderApplications() {
  const loggedIn = isLoggedIn(state._cachedSettings);
  els.statusHeader?.classList.toggle('hidden', !loggedIn);

  if (!loggedIn) {
    els.statusList.innerHTML = renderLoginGateHtml();
    return;
  }

  const visible = visibleApplications();

  if (visible.length === 0) {
    els.statusList.innerHTML = '<div class="empty-state">No applications yet. Create one from Home.</div>';
    return;
  }

  els.statusList.innerHTML = visible.map((item) => renderScheduleItem(item)).join('');
}

async function updateApplication(id, patch) {
  const index = state.applications.findIndex((item) => item.id === id);
  if (index === -1) return;
  state.applications[index] = { ...state.applications[index], ...patch };
  if (state.demo.appId === id && patch.id) {
    state.demo.appId = patch.id;
  }
  await saveApplications(state.applications);
  renderApplications();
}

async function createBidForApplication(appId, settings, { forceClearanceCheck = false } = {}) {
  const app = getApplication(appId);
  if (!app) return;

  await updateApplication(appId, { status: 'pending', message: 'Creating bid…', askType: null, askBids: [] });

  try {
    const bid = await createBid({
      jobTitle: app.jobTitle,
      companyName: app.companyName,
      jobRawText: app.jobRawText,
      allowDuplicate: true,
      forceClearanceCheck,
      ...(app.jobSiteNote ? { note: app.jobSiteNote } : {}),
    });
    const completed = bidToApplication(bid, settings.webAppUrl);
    await updateApplication(appId, {
      id: completed.id,
      title: completed.title,
      status: 'complete',
      url: completed.url,
      askType: null,
      askBids: [],
      message: '',
      manualApply: false,
    });
    await pushHistory({ action: 'created bid', title: completed.title });
    if (state.demo.appId === appId) {
      const app = getApplication(appId);
      await loadDemoBidData(app);
      await setActiveDemoBid(app);
    }
  } catch (err) {
    if (err instanceof BidCreateError && err.code === 'CLEARANCE_REQUIRED') {
      await updateApplication(appId, {
        status: 'ask',
        askType: 'clearance',
        askBids: [],
        message: 'This job requires clearance. Do you want to continue?',
      });
      return;
    }
    await updateApplication(appId, {
      status: 'failed',
      message: err.message || 'Failed to create bid.',
      manualApply: true,
    });
  }
}

async function detectJobTitleFromDescription(jobRawText) {
  try {
    const preview = await parseJobPreview(jobRawText);
    return preview.jobTitle?.trim() || preview.jobParsed?.jobTitle?.trim() || '';
  } catch {
    return '';
  }
}

async function resolveJobTitle(typedTitle, jobRawText) {
  const trimmed = typedTitle?.trim();
  if (trimmed) return trimmed;
  return detectJobTitleFromDescription(jobRawText);
}

async function proceedAfterCompanyCheck(appId, settings) {
  const app = getApplication(appId);
  if (!app) return;

  const duplicateBids = await getDuplicateTitleBids(app.companyName, app.jobTitle);
  if (duplicateBids.length > 0) {
    await updateApplication(appId, {
      status: 'ask',
      askType: 'duplicate_title',
      askBids: duplicateBids,
      skipCompanyCheck: true,
      message: 'You already applied for this job title. Delete the prior bid to continue.',
    });
    return;
  }

  await createBidForApplication(appId, settings);
}

async function runApplicationFlow(appId, { jobTitle, companyName, jobRawText }, settings) {
  const company = companyName?.trim() || '';
  const description = jobRawText?.trim() || '';

  if (!company || !description) {
    await updateApplication(appId, {
      status: 'failed',
      title: company ? `Application at ${company}` : 'Application',
      message: 'Company name and job description are required.',
      manualApply: true,
    });
    return;
  }

  let title = jobTitle?.trim() || '';
  if (!title) {
    await updateApplication(appId, {
      title: `Application at ${company}`,
      companyName: company,
      jobRawText: description,
      message: 'Detecting job title…',
    });
    title = (await resolveJobTitle('', description)) || 'Untitled Job';
  }

  await updateApplication(appId, {
    title: `${title} at ${company}`,
    jobTitle: title,
    companyName: company,
    jobRawText: description,
    message: 'Checking previous applications…',
  });

  const app = getApplication(appId);
  if (!app?.skipCompanyCheck) {
    const recentBids = await getCompanyRecentBids(company);
    if (recentBids.length > 0) {
      await updateApplication(appId, {
        status: 'ask',
        askType: 'company_recent',
        askBids: recentBids,
        message: 'A recent application exists for this company. Do you want to continue?',
      });
      return;
    }
  }

  await proceedAfterCompanyCheck(appId, settings);
}

async function handleContinueApplication(appId) {
  const app = getApplication(appId);
  if (!app || app.status !== 'ask') return;

  const settings = await getSettings();

  if (app.askType === 'company_recent') {
    await updateApplication(appId, { skipCompanyCheck: true, status: 'pending', askType: null });
    await proceedAfterCompanyCheck(appId, settings);
    return;
  }

  if (app.askType === 'clearance') {
    await createBidForApplication(appId, settings, { forceClearanceCheck: true });
    return;
  }

  if (app.askType === 'duplicate_title') {
    const duplicateBids = await getDuplicateTitleBids(app.companyName, app.jobTitle);
    if (duplicateBids.length > 0) return;
    await createBidForApplication(appId, settings);
  }
}

async function handleCancelApplication(appId) {
  await updateApplication(appId, {
    status: 'failed',
    message: 'Application cancelled.',
    askType: null,
    askBids: [],
    manualApply: false,
  });
}

async function handleRetryApplication(appId) {
  const app = getApplication(appId);
  if (!app || app.status !== 'failed' || !app.manualApply) return;

  const settings = await getSettings();
  if (!isLoggedIn(settings)) {
    alert('Please log in first');
    return;
  }

  await updateApplication(appId, {
    status: 'pending',
    message: 'Retrying…',
    manualApply: false,
  });

  try {
    await runApplicationFlow(
      appId,
      {
        jobTitle: app.jobTitle || '',
        companyName: app.companyName || '',
        jobRawText: app.jobRawText || '',
      },
      settings,
    );
  } catch (err) {
    await updateApplication(appId, {
      status: 'failed',
      message: err.message || 'Something went wrong.',
      manualApply: true,
    });
  }
}

async function handleDeleteAskBid(appId, bidId) {
  const app = getApplication(appId);
  if (!app) return;

  state.deletingAskBidId = { appId, bidId };
  renderApplications();

  try {
    await deleteBid(bidId);
    const askBids = (app.askBids || []).filter((bid) => bid._id !== bidId);
    const settings = await getSettings();

    if (app.askType === 'company_recent') {
      const stillRecent = askBids.filter((bid) => isWithin10Days(bid.createdAt));
      if (stillRecent.length === 0) {
        await updateApplication(appId, { askBids: [], askType: null, skipCompanyCheck: true, status: 'pending' });
        await proceedAfterCompanyCheck(appId, settings);
        return;
      }
      await updateApplication(appId, { askBids: stillRecent });
      return;
    }

    await updateApplication(appId, { askBids });

    if (app.askType === 'duplicate_title' && askBids.length === 0) {
      await createBidForApplication(appId, settings);
    }
  } catch (err) {
    alert(err.message || 'Failed to delete application.');
  } finally {
    state.deletingAskBidId = null;
    renderApplications();
  }
}

function shouldDeleteBidOnServer(item) {
  return item.status === 'complete' && isBackendBidId(item.id);
}

function getDemoApplication() {
  if (!state.demo.appId) return null;
  return getApplication(state.demo.appId);
}

function canUseBidAssets(application) {
  return application?.status === 'complete' && isBackendBidId(application?.id);
}

function paintDemoView() {
  if (!els.demoContent) return;
  if (!isLoggedIn(state._cachedSettings)) {
    els.demoContent.innerHTML = renderLoginGateHtml();
    return;
  }
  const application = getDemoApplication();
  els.demoContent.innerHTML = renderDemoHtml({
    application,
    bid: state.demo.bid,
    loading: state.demo.loading,
    error: state.demo.error,
    qnaHistory: state.demo.qnaHistory,
    qnaAnswer: state.demo.qnaAnswer,
    qnaGenerating: state.demo.qnaGenerating,
    pendingQuestion: state.demo.pendingQuestion,
    qnaQuestion: state.demo.qnaQuestion,
    selectedQnaId: state.demo.selectedQnaId,
    copiedAnswerId: state.demo.copiedAnswerId,
    assistantTab: state.demo.assistantTab,
    noteText: state.demo.noteText,
    savingNote: state.demo.savingNote,
    noteSaveSuccess: state.demo.noteSaveSuccess,
    copyCoverOk: state.demo.copyCoverOk,
    demoActionsOpen: state.demo.actionsOpen,
    canUseBidAssets: canUseBidAssets(application),
  });
}

async function loadDemoBidData(application) {
  if (!canUseBidAssets(application)) {
    state.demo.bid = null;
    state.demo.qnaHistory = [];
    state.demo.error = null;
    state.demo.loading = false;
    paintDemoView();
    return;
  }

  state.demo.loading = true;
  state.demo.error = null;
  paintDemoView();

  try {
    const profile = await fetchUserProfile();
    state.demo.userName = userNameFromProfile(profile);
    const [bid, qnaHistory] = await Promise.all([fetchBid(application.id), fetchBidQnA(application.id)]);
    state.demo.bid = bid;
    state.demo.qnaHistory = qnaHistory || [];
    state.demo.noteText = bid.note ?? '';
  } catch (err) {
    state.demo.bid = null;
    state.demo.qnaHistory = [];
    state.demo.error = err.message || 'Failed to load bid details.';
  } finally {
    state.demo.loading = false;
    paintDemoView();
  }
}

async function setActiveDemoBid(application) {
  if (!application || !canUseBidAssets(application)) return;

  await chrome.storage.local.set({
    activeDemoBidId: application.id,
    activeDemoAppId: application.id,
  });
  chrome.runtime.sendMessage({
    type: 'UPDATE_SELECTION_CONTEXT',
    activeDemoBidId: application.id,
  }).catch?.(() => {});
}

function notifySelectionView(name) {
  try {
    chrome.runtime.sendMessage({
      type: 'UPDATE_SELECTION_CONTEXT',
      activeSidePanelView: name,
    });
  } catch {
    /* ignore */
  }
}

function clearActiveDemoBidContext() {
  void chrome.storage.local.remove(['activeDemoBidId', 'activeDemoAppId']);
  try {
    chrome.runtime.sendMessage({
      type: 'UPDATE_SELECTION_CONTEXT',
      activeDemoBidId: null,
    });
  } catch {
    /* ignore */
  }
}

async function generateDemoAnswer(question) {
  const application = getDemoApplication();
  if (!application || !canUseBidAssets(application)) {
    throw new Error('Open a completed bid in Demo first.');
  }

  if (!state.demo.bid) {
    await loadDemoBidData(application);
  }

  state.demo.qnaGenerating = true;
  state.demo.qnaAnswer = '';
  state.demo.pendingQuestion = question;
  state.demo.selectedQnaId = null;
  state.demo.assistantTab = 'qna';
  state.demo.error = null;
  paintDemoView();

  try {
    const result = await generateBidQnA(application.id, question);
    state.demo.qnaAnswer = result.answer || '';
    state.demo.qnaHistory = await fetchBidQnA(application.id);
    state.demo.qnaQuestion = '';
  } finally {
    state.demo.qnaGenerating = false;
    state.demo.pendingQuestion = '';
    paintDemoView();
  }
}

async function processPendingDemoQuestion(pending) {
  if (!pending?.question) return;

  await chrome.storage.local.remove('pendingDemoQuestion');

  let app = state.applications.find(
    (item) => item.id === pending.appId || item.id === pending.bidId,
  );
  if (!app && pending.bidId) {
    app = state.applications.find((item) => isBackendBidId(item.id) && item.id === pending.bidId);
  }

  if (pending.answer) {
    if (app && state.demo.appId === app.id && document.querySelector('.view-active[data-view="demo"]')) {
      state.demo.qnaAnswer = pending.answer;
      state.demo.qnaGenerating = false;
      state.demo.pendingQuestion = '';
      state.demo.assistantTab = 'qna';
      state.demo.error = null;
      try {
        state.demo.qnaHistory = await fetchBidQnA(app.id);
      } catch {
        /* history refresh is optional */
      }
      paintDemoView();
    }
    return;
  }

  if (!app) {
    switchView('demo');
    state.demo.error = 'Could not find the application for this question. Open the bid in Demo first.';
    paintDemoView();
    return;
  }

  if (state.demo.appId !== app.id) {
    state.demo.appId = app.id;
    switchView('demo');
    await setActiveDemoBid(app);
    await loadDemoBidData(app);
  } else {
    switchView('demo');
  }

  try {
    await generateDemoAnswer(pending.question.trim());
  } catch (err) {
    state.demo.error = err.message || 'Failed to generate answer.';
    paintDemoView();
  }
}

async function openDemoForApplication(appId) {
  const application = getApplication(appId);
  if (!application || application.status !== 'complete') return;

  state.statusActionsOpenId = null;
  state.demo.actionsOpen = false;
  state.demo.appId = appId;
  state.demo.bid = null;
  state.demo.error = null;
  state.demo.qnaHistory = [];
  state.demo.qnaAnswer = '';
  state.demo.qnaQuestion = '';
  state.demo.qnaGenerating = false;
  state.demo.pendingQuestion = '';
  state.demo.selectedQnaId = null;
  state.demo.copiedAnswerId = null;
  state.demo.assistantTab = 'qna';
  state.demo.noteText = '';
  state.demo.savingNote = false;
  state.demo.noteSaveSuccess = false;
  state.demo.copyCoverOk = false;

  switchView('demo');
  paintDemoView();
  await setActiveDemoBid(application);
  await loadDemoBidData(application);
}

async function copyTextToClipboard(text) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      /* fallback below */
    }
  }

  try {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-9999px';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textArea);
    return ok;
  } catch {
    return false;
  }
}

async function handleDemoAction(action, dataset = {}) {
  if (action === 'back-to-status') {
    state.demo.actionsOpen = false;
    switchView('status');
    return;
  }

  if (action === 'toggle-demo-actions') {
    state.demo.actionsOpen = !state.demo.actionsOpen;
    paintDemoView();
    return;
  }

  if (action === 'demo-finish') {
    const application = getDemoApplication();
    if (!application) return;
    state.demo.actionsOpen = false;
    scheduleFinish(application);
    switchView('status');
    return;
  }

  if (action === 'demo-delete') {
    const application = getDemoApplication();
    if (!application) return;
    state.demo.actionsOpen = false;
    scheduleDelete(application);
    switchView('status');
    return;
  }

  if (action === 'select-qna') {
    state.demo.selectedQnaId = dataset.qnaId || null;
    paintDemoView();
    return;
  }

  const application = getDemoApplication();
  const bid = state.demo.bid;
  if (!application || !canUseBidAssets(application) || !bid) return;

  try {
    if (action === 'qna-generate') {
      const input = document.getElementById('demoQnaInput');
      const question = (input?.value || state.demo.qnaQuestion).trim();
      if (!question || state.demo.qnaGenerating) return;
      await generateDemoAnswer(question);
      return;
    }

    if (action === 'copy-qna-answer') {
      const qnaId = dataset.qnaId;
      const selected = qnaId && qnaId !== 'current'
        ? state.demo.qnaHistory.find((q) => q._id === qnaId)
        : null;
      const text = selected?.answer ?? state.demo.qnaAnswer;
      if (!text) return;
      const ok = await copyTextToClipboard(text);
      if (!ok) {
        alert('Unable to copy answer. Please try again.');
        return;
      }
      state.demo.copiedAnswerId = qnaId || 'current';
      paintDemoView();
      setTimeout(() => {
        state.demo.copiedAnswerId = null;
        paintDemoView();
      }, 2000);
      return;
    }

    if (action === 'save-note') {
      const input = document.getElementById('demoNoteInput');
      const note = input?.value ?? state.demo.noteText;
      state.demo.savingNote = true;
      state.demo.noteSaveSuccess = false;
      paintDemoView();
      try {
        const updated = await updateBidNote(application.id, note);
        state.demo.bid = updated;
        state.demo.noteText = updated.note ?? note;
        state.demo.noteSaveSuccess = true;
      } finally {
        state.demo.savingNote = false;
        paintDemoView();
        if (state.demo.noteSaveSuccess) {
          setTimeout(() => {
            state.demo.noteSaveSuccess = false;
            paintDemoView();
          }, 2000);
        }
      }
      return;
    }

    if (action === 'resume-docx') {
      if (!bid.tailoredResumeDocxUrl) return;
      await downloadResumeFile(
        bid.tailoredResumeDocxUrl,
        buildDownloadFilename(bid, state.demo.userName, 'docx'),
        'docx',
      );
      return;
    }

    if (action === 'resume-pdf') {
      if (!bid.tailoredResumeDocxUrl) return;
      await downloadResumeFile(
        bid.tailoredResumeDocxUrl,
        buildDownloadFilename(bid, state.demo.userName, 'pdf'),
        'pdf',
      );
      return;
    }

    if (action === 'cover-docx' || action === 'cover-pdf') {
      if (!bid.coverLetterText) return;
      const format = action === 'cover-pdf' ? 'pdf' : 'docx';
      await downloadCoverLetterFile(
        bid.coverLetterText,
        buildDownloadFilename(bid, state.demo.userName, format, 'Cover Letter'),
        format,
      );
      return;
    }

    if (action === 'copy-cover') {
      if (!bid.coverLetterText) return;
      const ok = await copyTextToClipboard(bid.coverLetterText);
      if (!ok) {
        alert('Unable to copy cover letter. Please try again.');
        return;
      }
      state.demo.copyCoverOk = true;
      paintDemoView();
      setTimeout(() => {
        state.demo.copyCoverOk = false;
        paintDemoView();
      }, 2000);
      return;
    }
  } catch (err) {
    alert(err.message || 'Action failed. Please try again.');
    state.demo.qnaGenerating = false;
    paintDemoView();
  }
}

function renderUndoStack() {
  if (state.pendingDeletes.size === 0) {
    els.undoStack.innerHTML = '';
    return;
  }

  els.undoStack.innerHTML = Array.from(state.pendingDeletes.values())
    .map(({ item, expiresAt, deleteOnServer }) => {
      const sec = Math.max(0, Math.ceil((expiresAt - state.now) / 1000));
      const actionLabel = deleteOnServer ? 'Deleted' : 'Finished';
      return `
        <div class="undo-toast">
          <span class="undo-toast-text">${actionLabel} "${escapeHtml(item.title)}"</span>
          <button type="button" class="undo-btn" data-undo-btn="${item.id}">Undo (${sec}s)</button>
        </div>`;
    })
    .join('');
}

async function finalizeDelete(id) {
  const pending = state.pendingDeletes.get(id);
  if (!pending) return;

  const { item } = pending;

  if (shouldDeleteBidOnServer(item) && pending.deleteOnServer) {
    try {
      await deleteBid(item.id);
    } catch (err) {
      clearTimeout(state.deleteTimers.get(id));
      state.deleteTimers.delete(id);
      state.pendingDeletes.delete(id);
      renderApplications();
      renderUndoStack();
      alert(err.message || 'Failed to delete bid. Please try again.');
      return;
    }
  }

  clearTimeout(state.deleteTimers.get(id));
  state.deleteTimers.delete(id);
  state.pendingDeletes.delete(id);

  state.applications = state.applications.filter((app) => app.id !== id);
  if (state.demo.appId === id) {
    state.demo.appId = null;
    state.demo.bid = null;
    paintDemoView();
    void clearActiveDemoBidContext();
  }
  await saveApplications(state.applications);
  await pushHistory({ action: 'deleted', title: pending.item.title });

  renderApplications();
  renderUndoStack();
}

function scheduleRemove(item, { deleteOnServer = true } = {}) {
  if (state.pendingDeletes.has(item.id)) return;

  state.statusActionsOpenId = null;
  state.demo.actionsOpen = false;
  const expiresAt = Date.now() + UNDO_DELAY_MS;
  state.pendingDeletes.set(item.id, {
    item,
    expiresAt,
    deleteOnServer: deleteOnServer && shouldDeleteBidOnServer(item),
  });
  state.deleteTimers.set(item.id, setTimeout(() => void finalizeDelete(item.id), UNDO_DELAY_MS));

  renderApplications();
  renderUndoStack();
}

function scheduleFinish(item) {
  scheduleRemove(item, { deleteOnServer: false });
}

function scheduleDelete(item) {
  scheduleRemove(item, { deleteOnServer: true });
}

function undoDelete(id) {
  clearTimeout(state.deleteTimers.get(id));
  state.deleteTimers.delete(id);
  state.pendingDeletes.delete(id);
  renderApplications();
  renderUndoStack();
}

async function loadApplications() {
  state.applications = await getApplications();
  renderApplications();
}

function paintSettingsView() {
  if (!els.settingsContent) return;
  const loggedIn = Boolean(state._cachedSettings?.token);
  if (!loggedIn) {
    els.settingsContent.innerHTML = renderLoginGateHtml();
    return;
  }
  els.settingsContent.innerHTML = renderSettingsHtml({
    loggedIn: true,
    loading: state.settingsView.loading,
    settings: state.settingsView.data,
    firstName: state.settingsView.firstName,
    lastName: state.settingsView.lastName,
    resumeExperienceType: state.settingsView.resumeExperienceType,
    savingProfile: state.settingsView.savingProfile,
    uploading: state.settingsView.uploading,
    message: state.settingsView.message,
  });
}

async function loadSettingsView() {
  state._cachedSettings = await getSettings();

  if (!isLoggedIn(state._cachedSettings)) {
    state.settingsView.loading = false;
    state.settingsView.data = null;
    paintSettingsView();
    return;
  }

  state.settingsView.loading = true;
  state.settingsView.message = '';
  paintSettingsView();

  try {
    const profile = await fetchUserProfile();
    state.settingsView.data = profile;
    state.settingsView.firstName = profile.firstName || '';
    state.settingsView.lastName = profile.lastName || '';
    state.settingsView.resumeExperienceType = profile.resumeExperienceType === 2 ? 2 : 1;
  } catch (err) {
    if (!isSessionExpiredError(err)) {
      state.settingsView.message = err.message || 'Failed to load settings.';
    }
    state.settingsView.data = null;
  } finally {
    state.settingsView.loading = false;
    paintSettingsView();
  }
}

async function handleSettingsProfileSave(form) {
  const fd = new FormData(form);
  const firstName = String(fd.get('firstName') || '').trim();
  const lastName = String(fd.get('lastName') || '').trim();
  const resumeExperienceType = Number(fd.get('resumeExperienceType')) === 2 ? 2 : 1;

  state.settingsView.savingProfile = true;
  state.settingsView.message = '';
  paintSettingsView();

  try {
    await updateUserProfile({ firstName, lastName, resumeExperienceType });
    state.settingsView.message = 'Profile updated successfully!';
    state.settingsView.firstName = firstName;
    state.settingsView.lastName = lastName;
    state.settingsView.resumeExperienceType = resumeExperienceType;
    await refreshProfileFromApi(await getSettings());
    const profile = await fetchUserProfile();
    state.settingsView.data = profile;
  } catch (err) {
    if (!isSessionExpiredError(err)) {
      state.settingsView.message = err.message || 'Failed to update profile';
    }
  } finally {
    state.settingsView.savingProfile = false;
    paintSettingsView();
  }
}

async function handleSettingsFileUpload(type, file) {
  if (!file) return;

  state.settingsView.uploading = type;
  state.settingsView.message = '';
  paintSettingsView();

  try {
    await uploadUserResume(file, type);
    state.settingsView.message = `${type === 'template' ? 'Template' : 'Default'} resume uploaded successfully!`;
    const profile = await fetchUserProfile();
    state.settingsView.data = profile;
  } catch (err) {
    if (!isSessionExpiredError(err)) {
      state.settingsView.message = err.message || 'Upload failed';
    }
  } finally {
    state.settingsView.uploading = null;
    paintSettingsView();
  }
}

function switchView(name) {
  document.querySelectorAll('.view').forEach((v) => {
    v.classList.toggle('view-active', v.dataset.view === name);
  });
  document.querySelectorAll('.nav-item[data-nav]').forEach((btn) => {
    btn.classList.toggle('nav-item-active', btn.dataset.nav === name);
  });
  void chrome.storage.local.set({ activeSidePanelView: name });
  notifySelectionView(name);
  if (name === 'demo') {
    const application = getDemoApplication();
    if (application) void setActiveDemoBid(application);
    paintDemoView();
  }
  if (name === 'settings') void loadSettingsView();
}

function refreshAuthGatedViews() {
  const loggedIn = isLoggedIn(state._cachedSettings);
  els.homeLoggedInContent?.classList.toggle('hidden', !loggedIn);
  els.homeLoginGate?.classList.toggle('hidden', loggedIn);
  if (loggedIn) {
    void loadHomeJobSiteSettings();
  }
  renderApplications();
  paintDemoView();
  paintSettingsView();
}

function isLoggedIn(settings) {
  return Boolean(settings?.token);
}

let sessionExpiredHandling = false;

async function handleSessionExpired() {
  if (sessionExpiredHandling) return;
  sessionExpiredHandling = true;
  try {
    hideAccountMenu();
    state._cachedSettings = await getSettings();
    renderProfileChip(state._cachedSettings);
    refreshAuthGatedViews();
    openLoginModal(SESSION_EXPIRED_MESSAGE);
  } finally {
    setTimeout(() => {
      sessionExpiredHandling = false;
    }, 1000);
  }
}

function renderProfileChip(settings) {
  const loggedIn = isLoggedIn(settings);
  if (loggedIn && settings.profileInitials) {
    els.profileChipIcon.classList.add('hidden');
    els.profileChipInitials.classList.remove('hidden');
    els.profileChipInitials.textContent = settings.profileInitials;
    els.profileChip.title = settings.userEmail || 'Account';
    els.profileChip.setAttribute('aria-label', 'Account');
  } else {
    els.profileChipIcon.classList.remove('hidden');
    els.profileChipInitials.classList.add('hidden');
    els.profileChipInitials.textContent = '';
    els.profileChip.title = 'Log in';
    els.profileChip.setAttribute('aria-label', 'Log in');
  }
}

function hideAccountMenu() {
  els.accountMenu.classList.add('hidden');
}

function toggleAccountMenu() {
  els.accountMenu.classList.toggle('hidden');
}

async function refreshProfileFromApi(settings) {
  if (!isLoggedIn(settings)) {
    renderProfileChip(settings);
    return settings;
  }

  try {
    const profile = await fetchUserProfile();
    const next = await saveSettings({
      userEmail: profile.email || settings.userEmail,
      profileInitials: initialsFromProfile(profile),
    });
    renderProfileChip(next);
    return next;
  } catch (err) {
    if (isSessionExpiredError(err)) {
      state._cachedSettings = await getSettings();
      renderProfileChip(state._cachedSettings);
      return state._cachedSettings;
    }
    renderProfileChip(settings);
    return settings;
  }
}

async function handleLogin(email, password) {
  els.loginError.classList.add('hidden');
  els.loginError.textContent = '';

  const { access_token, user } = await loginWithCredentials(email, password);
  let settings = await saveSettings({
    token: access_token,
    userEmail: user.email,
    profileInitials: '',
  });

  settings = await refreshProfileFromApi(settings);
  state._cachedSettings = settings;
  return settings;
}

async function handleLogout() {
  hideAccountMenu();
  await saveSettings({ token: '', userEmail: '', profileInitials: '' });
  state._cachedSettings = await getSettings();
  renderProfileChip(state._cachedSettings);
  refreshAuthGatedViews();
}

function resetLoginPasswordVisibility() {
  const input = document.getElementById('loginPasswordInput');
  const toggle = document.getElementById('loginPasswordToggle');
  if (!input || !toggle) return;
  input.type = 'password';
  toggle.querySelector('.login-eye-open')?.classList.remove('hidden');
  toggle.querySelector('.login-eye-closed')?.classList.add('hidden');
  toggle.setAttribute('aria-label', 'Show password');
}

function openLoginModal(notice) {
  els.loginError.classList.add('hidden');
  els.loginError.textContent = '';
  els.loginForm.reset();
  resetLoginPasswordVisibility();
  if (notice) {
    els.loginError.textContent = notice;
    els.loginError.classList.remove('hidden');
  }
  els.loginModal.showModal();
}

async function handleProfileChipClick() {
  const settings = await getSettings();
  if (!isLoggedIn(settings)) {
    hideAccountMenu();
    openLoginModal();
    return;
  }
  toggleAccountMenu();
}

async function openExtensionProfileModal() {
  hideAccountMenu();
  paintExtensionProfileModal();
  els.extensionProfileMessage?.classList.add('hidden');
  els.extensionProfileMessage.textContent = '';
  const profile = await getExtensionProfile();
  populateExtensionProfileForm(els.extensionProfileForm, profile);
  els.extensionProfileModal?.showModal();
}

function paintExtensionProfileModal() {
  if (!els.extensionProfileModal) return;
  els.extensionProfileModal.innerHTML = renderExtensionProfileModalHtml();
  els.extensionProfileForm = document.getElementById('extensionProfileForm');
  els.extensionProfileMessage = document.getElementById('extensionProfileMessage');
}

async function handleExtensionProfileSave(e) {
  e.preventDefault();
  const saveBtn = document.getElementById('extensionProfileSaveBtn');
  if (saveBtn) saveBtn.disabled = true;

  try {
    const profile = readExtensionProfileForm(els.extensionProfileForm);
    await saveExtensionProfile(profile);
    els.extensionProfileMessage.textContent = 'Profile saved locally.';
    els.extensionProfileMessage.classList.remove('hidden');
    els.extensionProfileMessage.classList.remove('form-error');
    els.extensionProfileMessage.classList.add('extension-profile-message-success');
    window.setTimeout(() => {
      els.extensionProfileModal?.close();
    }, 600);
  } catch (err) {
    els.extensionProfileMessage.textContent = err.message || 'Failed to save profile.';
    els.extensionProfileMessage.classList.remove('hidden');
    els.extensionProfileMessage.classList.add('form-error');
    els.extensionProfileMessage.classList.remove('extension-profile-message-success');
  } finally {
    if (saveBtn) saveBtn.disabled = false;
  }
}

async function handleHomeCreate({ jobTitle, companyName, jobRawText, jobSite, otherJobSite }) {
  const settings = await getSettings();
  if (!isLoggedIn(settings)) {
    throw new Error('Please log in first');
  }

  const company = companyName.trim();
  const description = jobRawText.trim();
  const title = jobTitle.trim();

  if (!company) {
    els.homeCreateError.textContent = 'Company name is required';
    els.homeCreateError.classList.remove('hidden');
    throw new Error('Company name is required');
  }

  if (!description) {
    els.homeCreateError.textContent = 'Job description is required';
    els.homeCreateError.classList.remove('hidden');
    throw new Error('Job description is required');
  }

  const resolvedJobSite = await resolveFinalHomeJobSite();
  if (!resolvedJobSite) {
    const message = jobSite === OTHER_JOB_SITE ? 'Please enter a job site name' : 'Please select a job site';
    els.homeCreateError.textContent = message;
    els.homeCreateError.classList.remove('hidden');
    throw new Error(message);
  }

  els.homeCreateError.classList.add('hidden');
  els.homeCreateError.textContent = '';

  const jobSiteNote = formatJobSiteNote(resolvedJobSite);
  const wasOther = jobSite === OTHER_JOB_SITE;
  const appId = createId();
  const pendingItem = {
    id: appId,
    title: title ? `${title} at ${company}` : `Application at ${company}`,
    jobTitle: title,
    companyName: company,
    jobRawText: description,
    jobSiteNote,
    status: 'pending',
    createdAt: new Date().toISOString(),
    url: '',
    message: title ? 'Starting…' : 'Detecting job title…',
  };

  state.applications = [pendingItem, ...state.applications];
  await saveApplications(state.applications);
  renderApplications();
  await persistHomeJobSiteSelection(resolvedJobSite, wasOther);
  resetHomeForm();
  switchView('status');

  void runApplicationFlow(appId, { jobTitle: title, companyName: company, jobRawText: description }, settings).catch(
    async (err) => {
      if (isSessionExpiredError(err)) return;
      await updateApplication(appId, {
        status: 'failed',
        message: err.message || 'Something went wrong.',
        manualApply: true,
      });
    },
  );
}

async function openWebUrl(path = '/') {
  const { webAppUrl } = await getSettings();
  chrome.tabs.create({ url: `${webAppUrl.replace(/\/$/, '')}${path}` });
}

function bindEvents() {
  setUnauthorizedHandler(() => {
    void handleSessionExpired();
  });

  chrome.runtime.onMessage.addListener((message) => {
    if (message?.type === 'SESSION_EXPIRED') {
      void handleSessionExpired();
    }
  });

  document.querySelectorAll('.nav-item[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.nav));
  });

  document.getElementById('logoutBtn').addEventListener('click', () => void handleLogout());
  document.getElementById('extensionProfileBtn')?.addEventListener('click', () => void openExtensionProfileModal());
  els.extensionProfileModal?.addEventListener('click', (e) => {
    if (e.target.closest('#extensionProfileCloseBtn')) {
      els.extensionProfileModal.close();
    }
  });
  els.extensionProfileModal?.addEventListener('submit', (e) => {
    if (e.target.id === 'extensionProfileForm') {
      void handleExtensionProfileSave(e);
    }
  });
  document.getElementById('loginPasswordToggle')?.addEventListener('click', () => {
    const input = document.getElementById('loginPasswordInput');
    const toggle = document.getElementById('loginPasswordToggle');
    if (!input || !toggle) return;
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    toggle.querySelector('.login-eye-open')?.classList.toggle('hidden', show);
    toggle.querySelector('.login-eye-closed')?.classList.toggle('hidden', !show);
    toggle.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
  });
  els.profileChip.addEventListener('click', (e) => {
    e.stopPropagation();
    void handleProfileChipClick();
  });
  els.accountMenu.addEventListener('click', (e) => e.stopPropagation());
  document.addEventListener('click', () => hideAccountMenu());

  els.loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(els.loginForm);
    const email = String(fd.get('email')).trim();
    const password = String(fd.get('password'));
    const submitBtn = document.getElementById('loginSubmitBtn');

    submitBtn.disabled = true;
    try {
      await handleLogin(email, password);
      els.loginForm.reset();
      resetLoginPasswordVisibility();
      els.loginModal.close();
      await loadApplications();
      refreshAuthGatedViews();
      const activeView = document.querySelector('.view-active')?.dataset.view;
      if (activeView === 'settings') void loadSettingsView();
    } catch (err) {
      els.loginError.textContent = err.message || 'Login failed';
      els.loginError.classList.remove('hidden');
    } finally {
      submitBtn.disabled = false;
    }
  });

  els.homeCreateForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(els.homeCreateForm);
    const jobTitle = String(fd.get('jobTitle') || '').trim();
    const companyName = String(fd.get('companyName') || '').trim();
    const jobRawText = String(fd.get('jobRawText') || '').trim();
    const jobSite = String(fd.get('jobSite') || 'HiringCafe');
    const otherJobSite = String(fd.get('otherJobSite') || '').trim();

    try {
      await handleHomeCreate({ jobTitle, companyName, jobRawText, jobSite, otherJobSite });
    } catch (err) {
      if (isSessionExpiredError(err)) return;
      if (
        err.message !== 'Please log in first'
        && err.message !== 'Company name is required'
        && err.message !== 'Job description is required'
        && err.message !== 'Please enter a job site name'
        && err.message !== 'Please select a job site'
      ) {
        els.homeCreateError.textContent = err.message || 'Failed to start application';
        els.homeCreateError.classList.remove('hidden');
      }
    }
  });

  els.homeJobDescTrigger?.addEventListener('click', () => openJobDescModal());
  els.homeJobSiteSelect?.addEventListener('change', () => toggleHomeOtherJobSiteInput());
  els.homeOtherJobSiteInput?.addEventListener('input', () => scheduleOtherJobSiteMatch());
  els.homeCompanyNameInput?.addEventListener('input', (e) => {
    scheduleHomeCompanyCheck(e.target.value);
  });
  els.homePreviousBidsWrap?.addEventListener('click', (e) => {
    const deleteBtn = e.target.closest('[data-delete-home-bid]');
    if (!deleteBtn) return;
    e.preventDefault();
    void handleDeleteHomePreviousBid(deleteBtn.dataset.deleteHomeBid);
  });
  document.getElementById('jobDescCloseBtn')?.addEventListener('click', () => closeJobDescModal());
  document.getElementById('jobDescCancelBtn')?.addEventListener('click', () => closeJobDescModal());
  document.getElementById('jobDescOkBtn')?.addEventListener('click', () => saveJobDescFromModal());

  els.statusList.addEventListener('click', (e) => {
    const continueBtn = e.target.closest('[data-continue-app]');
    if (continueBtn) {
      void handleContinueApplication(continueBtn.dataset.continueApp);
      return;
    }

    const cancelBtn = e.target.closest('[data-cancel-app]');
    if (cancelBtn) {
      void handleCancelApplication(cancelBtn.dataset.cancelApp);
      return;
    }

    const deleteAskBtn = e.target.closest('[data-delete-ask-bid]');
    if (deleteAskBtn) {
      void handleDeleteAskBid(deleteAskBtn.dataset.appId, deleteAskBtn.dataset.deleteAskBid);
      return;
    }

    const retryBtn = e.target.closest('[data-retry-app]');
    if (retryBtn) {
      void handleRetryApplication(retryBtn.dataset.retryApp);
      return;
    }

    const toggleActionsBtn = e.target.closest('[data-toggle-actions]');
    if (toggleActionsBtn) {
      e.preventDefault();
      e.stopPropagation();
      const id = toggleActionsBtn.dataset.toggleActions;
      state.statusActionsOpenId = state.statusActionsOpenId === id ? null : id;
      renderApplications();
      return;
    }

    const finishBtn = e.target.closest('[data-finish-id]');
    if (finishBtn) {
      e.preventDefault();
      e.stopPropagation();
      const item = getApplication(finishBtn.dataset.finishId);
      if (item) scheduleFinish(item);
      return;
    }

    const deleteBtn = e.target.closest('[data-delete-id]');
    if (deleteBtn) {
      e.preventDefault();
      e.stopPropagation();
      const item = getApplication(deleteBtn.dataset.deleteId);
      if (item) scheduleDelete(item);
      return;
    }

    if (state.statusActionsOpenId && !e.target.closest('.item-action-bar') && !e.target.closest('[data-toggle-actions]')) {
      state.statusActionsOpenId = null;
      renderApplications();
    }

    const demoTarget = e.target.closest('[data-open-demo]');
    if (
      demoTarget &&
      !e.target.closest(
        '[data-toggle-actions], [data-finish-id], [data-delete-id], [data-continue-app], [data-cancel-app], [data-delete-ask-bid], [data-retry-app]'
      )
    ) {
      void openDemoForApplication(demoTarget.dataset.openDemo);
      return;
    }
  });

  els.statusList.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    if (
      e.target.closest(
        '[data-toggle-actions], [data-finish-id], [data-delete-id], [data-continue-app], [data-cancel-app], [data-delete-ask-bid], [data-retry-app]'
      )
    ) {
      return;
    }
    const demoTarget = e.target.closest('[data-open-demo]');
    if (!demoTarget) return;
    e.preventDefault();
    void openDemoForApplication(demoTarget.dataset.openDemo);
  });

  els.demoContent?.addEventListener('click', (e) => {
    const tabBtn = e.target.closest('[data-demo-tab]');
    if (tabBtn) {
      state.demo.assistantTab = tabBtn.dataset.demoTab;
      paintDemoView();
      return;
    }

    const btn = e.target.closest('[data-demo-action]');
    if (!btn || btn.disabled) return;
    void handleDemoAction(btn.dataset.demoAction, btn.dataset);
  });

  els.demoContent?.addEventListener('input', (e) => {
    if (e.target.id === 'demoQnaInput') {
      state.demo.qnaQuestion = e.target.value;
      const sendBtn = els.demoContent.querySelector('[data-demo-action="qna-generate"]');
      if (sendBtn) sendBtn.disabled = !state.demo.qnaQuestion.trim() || state.demo.qnaGenerating;
    }
    if (e.target.id === 'demoNoteInput') {
      state.demo.noteText = e.target.value;
    }
  });

  els.demoContent?.addEventListener('keydown', (e) => {
    if (e.target.id === 'demoQnaInput' && e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      void handleDemoAction('qna-generate');
    }
  });

  els.settingsContent?.addEventListener('click', (e) => {
    const uploadBtn = e.target.closest('[data-settings-upload]');
    if (!uploadBtn || uploadBtn.disabled) return;
    const type = uploadBtn.dataset.settingsUpload;
    const inputId = type === 'template' ? 'settingsTemplateInput' : 'settingsDefaultInput';
    document.getElementById(inputId)?.click();
  });

  els.settingsContent?.addEventListener('change', (e) => {
    if (e.target.id === 'settingsTemplateInput') {
      void handleSettingsFileUpload('template', e.target.files?.[0]);
      e.target.value = '';
    }
    if (e.target.id === 'settingsDefaultInput') {
      void handleSettingsFileUpload('default', e.target.files?.[0]);
      e.target.value = '';
    }
  });

  els.settingsContent?.addEventListener('submit', (e) => {
    if (e.target.id === 'settingsProfileForm') {
      e.preventDefault();
      void handleSettingsProfileSave(e.target);
    }
  });

  els.undoStack.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-undo-btn]');
    if (btn) undoDelete(btn.dataset.undoBtn);
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    if (changes.pendingDemoQuestion?.newValue) {
      void processPendingDemoQuestion(changes.pendingDemoQuestion.newValue);
    }
    if (changes.pendingHomeFill?.newValue) {
      void processPendingHomeFill(changes.pendingHomeFill.newValue);
    }
  });
}

async function initAuth() {
  const settings = await getSettings();
  if (isLoggedIn(settings)) {
    await refreshProfileFromApi(settings);
    return;
  }
  renderProfileChip(settings);
}

async function init() {
  bindEvents();
  updateJobDescDisplay();
  state._cachedSettings = await getSettings();
  await initAuth();
  refreshAuthGatedViews();
  await loadApplications();

  const { pendingDemoQuestion, pendingHomeFill } = await chrome.storage.local.get([
    'pendingDemoQuestion',
    'pendingHomeFill',
  ]);
  if (pendingDemoQuestion) {
    await processPendingDemoQuestion(pendingDemoQuestion);
  }
  if (pendingHomeFill) {
    await processPendingHomeFill(pendingHomeFill);
  }

  const activeView = document.querySelector('.view-active')?.dataset.view || 'status';
  await chrome.storage.local.set({ activeSidePanelView: activeView });
  notifySelectionView(activeView);
  if (activeView === 'demo') {
    await setActiveDemoBid(getDemoApplication());
  }

  window.addEventListener('pageshow', () => {
    const view = document.querySelector('.view-active')?.dataset.view || 'status';
    void chrome.storage.local.set({ activeSidePanelView: view });
    notifySelectionView(view);
    if (view === 'demo') {
      void setActiveDemoBid(getDemoApplication());
    }
  });

  setInterval(() => {
    if (state.pendingDeletes.size === 0) return;
    state.now = Date.now();
    renderUndoStack();
  }, 250);
}

void init();
