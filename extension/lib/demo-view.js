export function isBackendBidId(id) {
  return typeof id === 'string' && /^[a-f\d]{24}$/i.test(id);
}

export function userNameFromProfile(profile) {
  const first = profile?.firstName?.trim();
  const last = profile?.lastName?.trim();
  if (first && last) return `${first} ${last}`;
  if (first) return first;
  if (last) return last;
  return 'Resume';
}

export function formatExperienceText(jobData = {}) {
  if (jobData.yearsExperienceMin && jobData.yearsExperienceMax) {
    return `${jobData.yearsExperienceMin} - ${jobData.yearsExperienceMax} years`;
  }
  if (jobData.yearsExperienceMin) return `${jobData.yearsExperienceMin}+ years`;
  if (jobData.yearsExperienceMax) return `${jobData.yearsExperienceMax} years max`;
  return null;
}

export function formatSalaryText(jobData = {}) {
  if (!jobData.salaryMin || !jobData.salaryMax) return null;
  const currency = jobData.salaryCurrency || 'USD';
  const period = jobData.salaryPeriod ? ` / ${jobData.salaryPeriod}` : '';
  return `${currency}${Number(jobData.salaryMin).toLocaleString()} - ${currency}${Number(jobData.salaryMax).toLocaleString()}${period}`;
}

export function buildDownloadFilename(bid, userName, extension, suffix) {
  const role = bid?.jobTitle || bid?.jobParsedJson?.jobTitle || 'Resume';
  const cleanRole = role.replace(/[^\w\s-]/g, '').trim();
  const suffixPart = suffix ? ` - ${suffix}` : '';
  return `${userName || 'Resume'} - ${cleanRole}${suffixPart}.${extension}`;
}

function escapeHtml(v) {
  return String(v)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

const CHEVRON_RIGHT = `<svg class="demo-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>`;

const ICON_WORD = `<svg class="demo-file-icon demo-file-icon-word" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="2" width="16" height="20" rx="2" fill="#2563eb"/><text x="12" y="15" text-anchor="middle" fill="white" font-size="9" font-weight="700" font-family="sans-serif">W</text></svg>`;

const ICON_PDF = `<svg class="demo-file-icon demo-file-icon-pdf" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="2" width="16" height="20" rx="2" fill="#dc2626"/><text x="12" y="14" text-anchor="middle" fill="white" font-size="7" font-weight="700" font-family="sans-serif">PDF</text></svg>`;

const ICON_MENU_DOTS = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="6" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="18" r="1.6"/></svg>`;

const ICON_SPARKLE = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z"/></svg>`;

const ICON_SEND = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/></svg>`;

const ICON_CHAT = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M8 10h8M8 14h5M12 21a9 9 0 100-18 9 9 0 000 18z"/></svg>`;

const ICON_DOWNLOAD = `<svg class="demo-download-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v10m0 0l3-3m-3 3-3-3M5 20h14"/></svg>`;

const ICON_COPY = `<svg class="demo-copy-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9 12l2 2 4-4"/></svg>`;

function docRow(label, action, iconHtml, disabled = false, showDownload = true) {
  return `
    <button type="button" class="demo-doc-row" data-demo-action="${action}" ${disabled ? 'disabled' : ''}>
      <span class="demo-doc-row-icon">${iconHtml}</span>
      <span class="demo-doc-row-label">${escapeHtml(label)}</span>
      ${showDownload ? `<span class="demo-doc-row-action">${ICON_DOWNLOAD}</span>` : ''}
    </button>`;
}

function renderDocumentsSection({ hasResume, hasCover, assetsDisabled, copyCoverOk }) {
  const fileCount = assetsDisabled ? 0 : 5;
  return `
    <section class="demo-section demo-doc-section">
      <div class="demo-doc-panel">
        <div class="demo-doc-panel-head">
          <h3 class="demo-doc-panel-title">Documents</h3>
          <span class="demo-doc-panel-count">${fileCount} files</span>
        </div>
        <div class="demo-doc-list">
          ${docRow('Resume (DOCX)', 'resume-docx', ICON_WORD, assetsDisabled || !hasResume)}
          ${docRow('Resume (PDF)', 'resume-pdf', ICON_PDF, assetsDisabled || !hasResume)}
          ${docRow('Cover Letter (DOCX)', 'cover-docx', ICON_WORD, assetsDisabled || !hasCover)}
          ${docRow('Cover Letter (PDF)', 'cover-pdf', ICON_PDF, assetsDisabled || !hasCover)}
          ${docRow(copyCoverOk ? 'Copied!' : 'Copy Cover Letter', 'copy-cover', ICON_COPY, assetsDisabled || !hasCover, false)}
        </div>
      </div>
    </section>`;
}

function jobDetailRow(label, value, { pill = false } = {}) {
  if (!value) return '';
  const valueHtml = pill
    ? `<span class="demo-job-pill">${escapeHtml(value)}</span>`
    : `<span class="demo-job-value">${escapeHtml(value)}</span>`;
  return `
    <div class="demo-job-row">
      <span class="demo-job-label">${escapeHtml(label)}</span>
      ${valueHtml}
    </div>`;
}

function renderJobDetailsSection({ remoteType, experience, salary }) {
  if (!remoteType && !experience && !salary) {
    return `
      <section class="demo-section demo-job-section">
        <p class="muted demo-no-data">No job details available.</p>
      </section>`;
  }

  return `
    <section class="demo-section demo-job-section">
      <div class="demo-job-details">
        ${jobDetailRow('Remote Type', remoteType, { pill: true })}
        ${jobDetailRow('Experience', experience)}
        ${jobDetailRow('Salary', salary)}
      </div>
    </section>`;
}

function statusBadgeHtml(status) {
  const label = status === 'complete' ? 'completed' : status;
  return `
    <span class="demo-status-badge status-${escapeHtml(status)}">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg>
      ${escapeHtml(label)}
    </span>`;
}

const DEMO_ACTION_FINISH_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 7h12M4 12h12M4 17h8M18 7l3 3-3 3"/></svg>`;

const DEMO_ACTION_DELETE_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>`;

function renderDemoActionBar() {
  return `
    <div class="demo-action-bar">
      <button type="button" class="demo-action-chip demo-action-chip-finish" data-demo-action="demo-finish">
        ${DEMO_ACTION_FINISH_ICON}
        <span>Finish</span>
      </button>
      <span class="demo-action-divider" aria-hidden="true"></span>
      <button type="button" class="demo-action-chip demo-action-chip-delete" data-demo-action="demo-delete">
        ${DEMO_ACTION_DELETE_ICON}
        <span>Delete</span>
      </button>
    </div>`;
}

function renderDemoHeader({ jobTitle, companyName, status, actionsOpen = false }) {
  return `
    <div class="demo-header">
      <button type="button" class="demo-back-btn" data-demo-action="back-to-status" aria-label="Back to applications">
        <span>← Back to applications</span>
      </button>
      <div class="demo-header-main">
        <div class="demo-header-text">
          <div class="demo-title-row">
            <h2 class="demo-title">${escapeHtml(jobTitle)}</h2>
            ${statusBadgeHtml(status)}
          </div>
          <p class="demo-company">${escapeHtml(companyName)}</p>
        </div>
        <button
          type="button"
          class="demo-header-mark${actionsOpen ? ' demo-header-mark-active' : ''}"
          data-demo-action="toggle-demo-actions"
          aria-label="More actions"
          aria-expanded="${actionsOpen ? 'true' : 'false'}"
        >
          ${ICON_MENU_DOTS}
        </button>
      </div>
      ${actionsOpen ? renderDemoActionBar() : ''}
    </div>`;
}

function formatRelativeTime(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days > 1 ? 's' : ''} ago`;
}

function renderAssistantTabs(activeTab) {
  const tabClass = (tab) =>
    `demo-assistant-tab${activeTab === tab ? ' demo-assistant-tab-active' : ''}`;
  return `
    <div class="demo-assistant-tabs">
      <button type="button" class="${tabClass('qna')}" data-demo-tab="qna">Q&amp;A</button>
      <button type="button" class="${tabClass('note')}" data-demo-tab="note">Notes</button>
    </div>`;
}

function renderQnaAssistant({
  qnaHistory,
  qnaAnswer,
  qnaGenerating,
  pendingQuestion,
  qnaQuestion,
  selectedQnaId,
  copiedAnswerId,
}) {
  const selectedQna = selectedQnaId ? qnaHistory.find((q) => q._id === selectedQnaId) ?? null : null;
  const displayedAnswer = selectedQna?.answer ?? qnaAnswer;
  const answerCopyId = selectedQna?._id ?? 'current';
  const answerLabel = selectedQna ? 'Answer' : 'Latest Answer';

  return `
    <div class="demo-assistant-card gradient-card">
      <div class="demo-assistant-head">
        <div class="demo-assistant-head-left">
          <span class="demo-assistant-icon">${ICON_SPARKLE}</span>
          <h3 class="demo-assistant-title">Q&amp;A Assistant</h3>
        </div>
        ${renderAssistantTabs('qna')}
      </div>

      <p class="demo-assistant-desc muted">
        Ask questions that companies might ask. Get answers based on your resume and this job.
        You can also highlight text on the application page and click <strong>Ask</strong>.
      </p>

      ${
        qnaGenerating && pendingQuestion
          ? `<div class="demo-qna-pending">
              <p class="demo-qna-pending-question">${escapeHtml(pendingQuestion)}</p>
              <p class="demo-qna-pending-status muted">Generating answer…</p>
            </div>`
          : ''
      }

      <textarea
        id="demoQnaInput"
        class="demo-assistant-textarea scrollbar-dark"
        rows="4"
        placeholder="Enter your question here... (Ctrl/Cmd + Enter)"
        ${qnaGenerating ? 'disabled' : ''}
      >${escapeHtml(qnaQuestion)}</textarea>

      <button
        type="button"
        class="demo-assistant-send"
        data-demo-action="qna-generate"
        ${!qnaQuestion.trim() || qnaGenerating ? 'disabled' : ''}
      >
        <span class="demo-assistant-send-icon">${ICON_SPARKLE}</span>
        <span>${qnaGenerating ? 'Generating…' : 'Send Question'}</span>
        <span class="demo-assistant-send-plane">${ICON_SEND}</span>
      </button>

      ${
        displayedAnswer
          ? `<div class="demo-assistant-answer-block">
              <div class="demo-assistant-answer-head">
                <span class="demo-assistant-answer-label">${answerLabel}</span>
                <button
                  type="button"
                  class="demo-assistant-copy"
                  data-demo-action="copy-qna-answer"
                  data-qna-id="${escapeHtml(answerCopyId)}"
                >
                  ${copiedAnswerId === answerCopyId ? 'Copied!' : 'Copy'}
                </button>
              </div>
              ${selectedQna ? `<p class="demo-assistant-selected-q muted">${escapeHtml(selectedQna.question)}</p>` : ''}
              <div class="demo-assistant-answer-box scrollbar-dark">
                <p class="demo-assistant-answer-text">${escapeHtml(displayedAnswer)}</p>
              </div>
            </div>`
          : ''
      }

      <div class="demo-assistant-history-wrap">
        ${
          qnaHistory.length > 0
            ? `<h4 class="demo-assistant-history-title">History</h4>
               <div class="demo-assistant-history scrollbar-dark">
                 ${qnaHistory
                   .slice(0, 10)
                   .map(
                     (qna) => `
                   <button
                     type="button"
                     class="demo-assistant-history-item${selectedQnaId === qna._id ? ' demo-assistant-history-item-active' : ''}"
                     data-demo-action="select-qna"
                     data-qna-id="${escapeHtml(qna._id)}"
                     title="${escapeHtml(qna.question)}"
                   >
                     <span class="demo-history-chat">${ICON_CHAT}</span>
                     <span class="demo-assistant-history-q">${escapeHtml(qna.question)}</span>
                     <span class="demo-history-meta">
                       <span class="demo-assistant-history-time">${formatRelativeTime(qna.createdAt)}</span>
                       ${CHEVRON_RIGHT}
                     </span>
                   </button>`,
                   )
                   .join('')}
               </div>`
            : !displayedAnswer
              ? '<p class="muted demo-no-data demo-assistant-empty">No Q&amp;A history yet.</p>'
              : ''
        }
      </div>
    </div>`;
}

function renderNoteAssistant({ noteText, savingNote, noteSaveSuccess }) {
  return `
    <div class="demo-assistant-card gradient-card">
      <div class="demo-assistant-head">
        <div class="demo-assistant-head-left">
          <span class="demo-assistant-icon">${ICON_SPARKLE}</span>
          <h3 class="demo-assistant-title">Q&amp;A Assistant</h3>
        </div>
        ${renderAssistantTabs('note')}
      </div>

      <textarea
        id="demoNoteInput"
        class="demo-assistant-textarea demo-assistant-note scrollbar-dark"
        placeholder="Write your notes here..."
        ${savingNote ? 'disabled' : ''}
      >${escapeHtml(noteText)}</textarea>

      <button
        type="button"
        class="demo-assistant-send"
        data-demo-action="save-note"
        ${savingNote ? 'disabled' : ''}
      >
        <span class="demo-assistant-send-icon">${ICON_SPARKLE}</span>
        <span>${savingNote ? 'Saving…' : noteSaveSuccess ? 'Saved!' : 'Save Note'}</span>
        <span class="demo-assistant-send-plane">${ICON_SEND}</span>
      </button>
    </div>`;
}

function renderAssistantSection(props) {
  if (props.assistantTab === 'note') {
    return renderNoteAssistant(props);
  }
  return renderQnaAssistant(props);
}

export function renderDemoHtml({
  application,
  bid,
  loading,
  error,
  qnaHistory,
  qnaAnswer,
  qnaGenerating,
  pendingQuestion,
  qnaQuestion,
  selectedQnaId,
  copiedAnswerId,
  assistantTab,
  noteText,
  savingNote,
  noteSaveSuccess,
  copyCoverOk,
  demoActionsOpen,
  canUseBidAssets,
}) {
  if (!application) {
    return `
      <div class="demo-empty">
        <h2 class="panel-title">Demo</h2>
        <p class="muted">Select an application from Status to view details.</p>
      </div>`;
  }

  if (loading) {
    const jobTitle = application.jobTitle || application.title || 'Application';
    const companyName = application.companyName || 'N/A';
    const status = application.status || 'pending';
    return `
      <div class="demo-view scrollbar-dark">
        ${renderDemoHeader({ jobTitle, companyName, status, actionsOpen: demoActionsOpen })}
        <p class="muted demo-loading-text">Loading bid details…</p>
      </div>`;
  }

  const jobData = bid?.jobParsedJson || {};
  const jobTitle = bid?.jobTitle || application.jobTitle || jobData.jobTitle || application.title || 'Untitled Job';
  const companyName = bid?.companyName || application.companyName || jobData.companyName || 'N/A';
  const status = application.status || 'pending';
  const experience = formatExperienceText(jobData);
  const salary = formatSalaryText(jobData);
  const remoteType = jobData.remoteType || jobData.location || null;
  const hasResume = Boolean(bid?.tailoredResumeDocxUrl);
  const hasCover = Boolean(bid?.coverLetterText);
  const assetsDisabled = !canUseBidAssets;

  return `
    <div class="demo-view scrollbar-dark">
      ${renderDemoHeader({ jobTitle, companyName, status, actionsOpen: demoActionsOpen })}

      ${error ? `<p class="demo-error">${escapeHtml(error)}</p>` : ''}

      ${!canUseBidAssets ? `<p class="demo-hint muted">Documents and Q&amp;A are available once the bid is complete.</p>` : ''}

      ${renderDocumentsSection({ hasResume, hasCover, assetsDisabled, copyCoverOk })}

      ${renderJobDetailsSection({ remoteType, experience, salary })}

      <section class="demo-section demo-qna-section">
        ${
          assetsDisabled
            ? '<p class="muted">Complete the bid to use Q&amp;A mode.</p>'
            : renderAssistantSection({
                qnaHistory,
                qnaAnswer,
                qnaGenerating,
                pendingQuestion,
                qnaQuestion,
                selectedQnaId,
                copiedAnswerId,
                assistantTab,
                noteText,
                savingNote,
                noteSaveSuccess,
              })
        }
      </section>
    </div>`;
}
