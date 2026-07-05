export const EXTENSION_PROFILE_FIELDS = [
  { name: 'firstName', label: 'First name', icon: 'user' },
  { name: 'middleName', label: 'Middle name', placeholder: '—' },
  { name: 'lastName', label: 'Last name', icon: 'user' },
  { name: 'email', label: 'Email', type: 'email', icon: 'mail' },
  { name: 'phoneNumber', label: 'Phone number', type: 'tel', icon: 'phone' },
  { name: 'linkedin', label: 'LinkedIn', icon: 'linkedin' },
  { name: 'github', label: 'GitHub', icon: 'github' },
  { name: 'universityName', label: 'University name', full: true, icon: 'graduation' },
  { name: 'address', label: 'Address', icon: 'home' },
  { name: 'city', label: 'City', icon: 'building' },
  { name: 'state', label: 'State', select: true, icon: 'map' },
  { name: 'postcode', label: 'Postcode', icon: 'postcode' },
  { name: 'country', label: 'Country', select: true, icon: 'flag' },
  { name: 'currentCompany', label: 'Current company', icon: 'company' },
];

const STATE_OPTIONS = [
  '', 'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut', 'Delaware',
  'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa', 'Kansas', 'Kentucky', 'Louisiana',
  'Maine', 'Maryland', 'Massachusetts', 'Michigan', 'Minnesota', 'Mississippi', 'Missouri', 'Montana',
  'Nebraska', 'Nevada', 'New Hampshire', 'New Jersey', 'New Mexico', 'New York', 'North Carolina',
  'North Dakota', 'Ohio', 'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island', 'South Carolina',
  'South Dakota', 'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington', 'West Virginia',
  'Wisconsin', 'Wyoming',
];

const COUNTRY_OPTIONS = [
  '', 'United States', 'United Kingdom', 'Canada', 'Australia', 'Germany', 'France', 'India', 'Other',
];

const ICONS = {
  mail: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>`,
  phone: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M6.5 4h3l1.5 5-2 1.5a11 11 0 005 5l1.5-2 5 1.5v3a2 2 0 01-2 2A14 14 0 014 6.5a2 2 0 012-2.5z"/></svg>`,
  linkedin: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.5 8.5a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM5 10h3v10H5V10zm5 0h2.9v1.4h.1c.4-.8 1.5-1.7 3.1-1.7 3.3 0 3.9 2.2 3.9 5v4.3H16v-3.8c0-.9 0-2.1-1.3-2.1s-1.5 1-1.5 2v3.9h-3V10z"/></svg>`,
  github: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 00-3.2 19.5c.5.1.7-.2.7-.5v-1.8c-2.9.6-3.5-1.4-3.5-1.4-.5-1.1-1.1-1.4-1.1-1.4-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.7.4-1.1.7-1.3-2.3-.3-4.7-1.1-4.7-5.1 0-1.1.4-2.1 1.1-2.8-.1-.3-.5-1.4.1-2.9 0 0 .9-.3 3 1.1a10.4 10.4 0 015.5 0c2.1-1.4 3-1.1 3-1.1.6 1.5.2 2.6.1 2.9.7.7 1.1 1.6 1.1 2.8 0 4-2.4 4.8-4.7 5.1.4.3.8 1 .8 2.1v3.1c0 .3.2.6.7.5A10 10 0 0012 2z"/></svg>`,
  graduation: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 9l9-4 9 4-9 4-9-4z"/><path d="M21 10v6M6 12.5V17a6 6 0 0012 0v-4.5"/></svg>`,
  home: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 10.5L12 4l8 6.5V20a1 1 0 01-1 1h-5v-6H10v6H5a1 1 0 01-1-1v-9.5z"/></svg>`,
  building: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 21V5a1 1 0 011-1h8a1 1 0 011 1v16M8 8h2M8 12h2M8 16h2M14 21V9h5v12"/></svg>`,
  map: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M9 18l-6 3V6l6-3 6 3 6-3v15l-6 3-6-3z"/><path d="M9 3v15M15 6v15"/></svg>`,
  postcode: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>`,
  flag: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 21V4M5 4h12l-2 3 2 3H5"/></svg>`,
  company: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 21V7a2 2 0 012-2h5v16M10 21V5h8a2 2 0 012 2v14M7 10h2M7 14h2M14 10h2M14 14h2"/></svg>`,
  briefcase: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="8" width="18" height="12" rx="2"/><path d="M8 8V6a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>`,
  user: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>`,
  avatar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="9" r="3.5"/><path d="M6 19.5c0-3.3 2.7-6 6-6s6 2.7 6 6"/></svg>`,
  link: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M10 14a5 5 0 007 0l1-1a5 5 0 00-7-7l-1 1M14 10a5 5 0 00-7 0l-1 1a5 5 0 007 7l1-1"/></svg>`,
  pin: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M12 21s6-5.2 6-10a6 6 0 10-12 0c0 4.8 6 10 6 10z"/><circle cx="12" cy="11" r="2.5"/></svg>`,
  save: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/></svg>`,
};

function renderSelect(name, label, options, icon) {
  return `
    <label class="extension-profile-field">
      <span class="extension-profile-label">${label}</span>
      <span class="extension-profile-input-wrap extension-profile-select-wrap">
        ${icon ? `<span class="extension-profile-input-icon">${ICONS[icon]}</span>` : ''}
        <select name="${name}" class="extension-profile-select">
          ${options.map((opt) => `<option value="${opt}">${opt || 'Select…'}</option>`).join('')}
        </select>
        <span class="extension-profile-select-chevron" aria-hidden="true">▾</span>
      </span>
    </label>`;
}

function renderInput(field) {
  const type = field.type || 'text';
  const iconHtml = field.icon ? `<span class="extension-profile-input-icon">${ICONS[field.icon]}</span>` : '';
  const placeholder = field.placeholder ? ` placeholder="${field.placeholder}"` : '';
  return `
    <label class="extension-profile-field${field.full ? ' extension-profile-field-full' : ''}${field.icon ? '' : ' extension-profile-field-no-icon'}">
      <span class="extension-profile-label">${field.label}</span>
      <span class="extension-profile-input-wrap">
        ${iconHtml}
        <input type="${type}" name="${field.name}"${placeholder} />
      </span>
    </label>`;
}

function renderSection(title, iconKey, contentHtml, wrapGrid = true) {
  const body = wrapGrid
    ? `<div class="extension-profile-grid">${contentHtml}</div>`
    : contentHtml;
  return `
    <section class="extension-profile-section">
      <div class="extension-profile-section-head">
        <span class="extension-profile-section-icon">${ICONS[iconKey]}</span>
        <h3 class="extension-profile-section-title">${title}</h3>
        <span class="extension-profile-section-rule" aria-hidden="true"></span>
      </div>
      ${body}
    </section>`;
}

export function renderExtensionProfileModalHtml() {
  const personal = `
    <div class="extension-profile-grid extension-profile-grid-3">
      ${renderInput(EXTENSION_PROFILE_FIELDS[0])}
      ${renderInput(EXTENSION_PROFILE_FIELDS[1])}
      ${renderInput(EXTENSION_PROFILE_FIELDS[2])}
    </div>
    <div class="extension-profile-grid extension-profile-grid-contact">
      ${renderInput(EXTENSION_PROFILE_FIELDS[3])}
      ${renderInput(EXTENSION_PROFILE_FIELDS[4])}
    </div>`;

  const links = `
    <div class="extension-profile-grid extension-profile-grid-2">
      ${renderInput(EXTENSION_PROFILE_FIELDS[5])}
      ${renderInput(EXTENSION_PROFILE_FIELDS[6])}
    </div>
    <div class="extension-profile-grid extension-profile-grid-1">
      ${renderInput(EXTENSION_PROFILE_FIELDS[7])}
    </div>`;

  const address = `
    <div class="extension-profile-grid extension-profile-grid-2">
      ${renderInput(EXTENSION_PROFILE_FIELDS[8])}
      ${renderInput(EXTENSION_PROFILE_FIELDS[9])}
    </div>
    <div class="extension-profile-grid extension-profile-grid-2">
      ${renderSelect('state', 'State', STATE_OPTIONS, 'map')}
      ${renderInput(EXTENSION_PROFILE_FIELDS[11])}
    </div>
    <div class="extension-profile-grid extension-profile-grid-2">
      ${renderSelect('country', 'Country', COUNTRY_OPTIONS, 'flag')}
    </div>`;

  const professional = `
    <div class="extension-profile-grid extension-profile-grid-1">
      ${renderInput(EXTENSION_PROFILE_FIELDS[13])}
    </div>`;

  return `
    <div class="extension-profile-inner">
      <header class="extension-profile-header">
        <div class="extension-profile-header-main">
          <div class="extension-profile-avatar">${ICONS.avatar}</div>
          <div class="extension-profile-head-text">
            <h2 class="extension-profile-title">Extension profile</h2>
          </div>
        </div>
        <button type="button" class="extension-profile-close" id="extensionProfileCloseBtn" aria-label="Close">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </header>

      <form method="dialog" class="extension-profile-form" id="extensionProfileForm">
        <div class="extension-profile-scroll scrollbar-dark">
          ${renderSection('Personal Information', 'user', personal, false)}
          ${renderSection('Professional Links', 'link', links, false)}
          ${renderSection('Address', 'pin', address, false)}
          ${renderSection('Professional Details (optional)', 'briefcase', professional, false)}
        </div>

        <p class="form-error extension-profile-message hidden" id="extensionProfileMessage"></p>

        <button type="submit" class="extension-profile-save" id="extensionProfileSaveBtn">
          ${ICONS.save}
          <span>Save profile</span>
        </button>
      </form>
    </div>`;
}

function ensureSelectOption(form, name, value) {
  if (!value) return;
  const select = form.elements.namedItem(name);
  if (!select || select.tagName !== 'SELECT') return;
  const exists = [...select.options].some((option) => option.value === value);
  if (!exists) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = value;
    select.appendChild(option);
  }
  select.value = value;
}

export function populateExtensionProfileForm(form, profile) {
  if (!form) return;
  const merged = {
    ...profile,
    country: profile.country || profile.county || '',
  };
  for (const field of EXTENSION_PROFILE_FIELDS) {
    const input = form.elements.namedItem(field.name);
    if (!input) continue;
    if (input.tagName === 'SELECT') {
      ensureSelectOption(form, field.name, merged[field.name] || '');
    } else {
      input.value = merged[field.name] || '';
    }
  }
}

export function readExtensionProfileForm(form) {
  const profile = {};
  for (const field of EXTENSION_PROFILE_FIELDS) {
    profile[field.name] = String(form.elements.namedItem(field.name)?.value || '').trim();
  }
  return profile;
}
