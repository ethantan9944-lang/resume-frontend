function escapeHtml(v) {
  return String(v)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function fileNameFromUrl(url) {
  if (!url) return '';
  return url.split('/').pop() || url;
}

const ICON_GEAR = `<svg class="settings-page-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>`;

const ICON_PROFILE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>`;

const ICON_TEMPLATE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/></svg>`;

const ICON_FOLDER = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V7z"/></svg>`;

const ICON_USER = `<svg class="settings-input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>`;

const ICON_SAVE = `<svg class="settings-save-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/></svg>`;

const ICON_CHECK = `<svg class="settings-upload-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 12l2.5 2.5L16 9"/></svg>`;

const ICON_DOC = `<svg class="settings-upload-doc" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6"/></svg>`;

const ICON_PENCIL = `<svg class="settings-change-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.12 2.12 0 013 3L7 19l-4 1 1-4 12.5-12.5z"/></svg>`;

const ICON_CHEVRON = `<svg class="settings-change-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>`;

function renderSettingsPageHeader(subtitle = 'Manage your profile and application preferences.') {
  return `
    <header class="settings-page-header">
      <div class="settings-page-icon-wrap">${ICON_GEAR}</div>
      <div class="settings-page-head-text">
        <h2 class="settings-page-title">Settings</h2>
        <p class="settings-page-subtitle">${escapeHtml(subtitle)}</p>
      </div>
    </header>`;
}

function renderSectionHead({ iconHtml, iconClass, title, subtitle, badge = '' }) {
  return `
    <div class="settings-section-head">
      <div class="settings-section-icon ${iconClass}">${iconHtml}</div>
      <div class="settings-section-head-text">
        <div class="settings-section-title-row">
          <h3 class="settings-section-title">${escapeHtml(title)}</h3>
          ${badge ? `<span class="settings-badge">${escapeHtml(badge)}</span>` : ''}
        </div>
        ${subtitle ? `<p class="settings-section-subtitle">${escapeHtml(subtitle)}</p>` : ''}
      </div>
    </div>`;
}

function renderUploadedStatus(url) {
  if (!url) return '';
  const fileName = fileNameFromUrl(url);
  return `
    <div class="settings-upload-status">
      <span class="settings-upload-status-icon">${ICON_CHECK}</span>
      <div class="settings-upload-status-text">
        <span class="settings-upload-status-label">Uploaded</span>
        <span class="settings-upload-status-file">${escapeHtml(fileName)}</span>
      </div>
      <span class="settings-upload-status-doc">${ICON_DOC}</span>
    </div>`;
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
];

function renderResumeExperienceTypeField(resumeExperienceType = 1) {
  const selected = resumeExperienceType === 2 ? 2 : 1;
  return `
    <div class="settings-field settings-field-full">
      <span class="settings-field-label">Resume experience format</span>
      <div class="settings-experience-options" role="radiogroup" aria-label="Resume experience format">
        ${RESUME_EXPERIENCE_OPTIONS.map(
          (option) => `
          <label class="settings-experience-option">
            <input
              type="radio"
              name="resumeExperienceType"
              value="${option.value}"
              ${selected === option.value ? 'checked' : ''}
            />
            <span class="settings-experience-option-body">
              <span class="settings-experience-option-title">${escapeHtml(option.title)}</span>
              <span class="settings-experience-option-desc">${escapeHtml(option.description)}</span>
            </span>
          </label>`,
        ).join('')}
      </div>
    </div>`;
}

function renderChangeButton(label, uploadType, uploading) {
  const isUploading = uploading === uploadType;
  return `
    <button type="button" class="settings-change-btn" data-settings-upload="${uploadType}" ${isUploading ? 'disabled' : ''}>
      ${ICON_PENCIL}
      <span>${isUploading ? 'Uploading…' : escapeHtml(label)}</span>
      ${ICON_CHEVRON}
    </button>`;
}

export function renderSettingsHtml({
  loggedIn,
  loading,
  settings,
  firstName,
  lastName,
  resumeExperienceType,
  savingProfile,
  uploading,
  message,
}) {
  if (!loggedIn) {
    return `
      <div class="settings-view scrollbar-dark">
        ${renderSettingsPageHeader()}
        <p class="settings-login-hint muted">Log in to manage your settings.</p>
      </div>`;
  }

  if (loading) {
    return `
      <div class="settings-view scrollbar-dark">
        ${renderSettingsPageHeader('Loading…')}
      </div>`;
  }

  const messageClass = message?.includes('success') ? 'settings-message-success' : 'settings-message-error';

  return `
    <div class="settings-view scrollbar-dark">
      ${renderSettingsPageHeader()}

      ${message ? `<p class="settings-message ${messageClass}">${escapeHtml(message)}</p>` : ''}

      <section class="settings-card">
        ${renderSectionHead({
          iconHtml: ICON_PROFILE,
          iconClass: 'settings-section-icon-blue',
          title: 'Profile Information',
          subtitle: 'Update your personal details.',
        })}
        <form class="settings-profile-form" id="settingsProfileForm">
          <div class="settings-field-row">
            <label class="settings-field">
              <span class="settings-field-label">First Name</span>
              <span class="settings-input-wrap">
                ${ICON_USER}
                <input type="text" name="firstName" id="settingsFirstName" value="${escapeHtml(firstName)}" placeholder="Enter your first name" autocomplete="given-name" />
              </span>
            </label>
            <label class="settings-field">
              <span class="settings-field-label">Last Name</span>
              <span class="settings-input-wrap">
                ${ICON_USER}
                <input type="text" name="lastName" id="settingsLastName" value="${escapeHtml(lastName)}" placeholder="Enter your last name" autocomplete="family-name" />
              </span>
            </label>
          </div>
          ${renderResumeExperienceTypeField(resumeExperienceType)}
          <button type="submit" class="settings-save-btn" ${savingProfile ? 'disabled' : ''}>
            ${ICON_SAVE}
            <span>${savingProfile ? 'Saving…' : 'Save Profile'}</span>
          </button>
        </form>
      </section>

      <section class="settings-card">
        ${renderSectionHead({
          iconHtml: ICON_TEMPLATE,
          iconClass: 'settings-section-icon-purple',
          title: 'Resume Template',
          badge: '.DOCX',
          subtitle:
            'Template with placeholders like {{summary}}, {{role_1}}, {{experience_1}}, etc. Used for generating tailored resumes.',
        })}
        ${renderUploadedStatus(settings?.templateResumeDocxUrl)}
        <input type="file" accept=".docx" class="hidden" id="settingsTemplateInput" />
        ${renderChangeButton('Change Template', 'template', uploading)}
      </section>

      <section class="settings-card">
        ${renderSectionHead({
          iconHtml: ICON_FOLDER,
          iconClass: 'settings-section-icon-blue',
          title: 'Default Resume',
          badge: '.DOCX',
          subtitle:
            "Your default resume. Used when you don't generate a tailored resume but want to generate a cover letter.",
        })}
        ${renderUploadedStatus(settings?.defaultResumeDocxUrl)}
        <input type="file" accept=".docx" class="hidden" id="settingsDefaultInput" />
        ${renderChangeButton('Change Default Resume', 'default', uploading)}
      </section>
    </div>`;
}
