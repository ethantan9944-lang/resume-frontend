const DEFAULT_SETTINGS = {
  apiUrl: "https://api.meerkatbet.com",
  webAppUrl: 'http://localhost:3000',
  token: '',
  userEmail: '',
  profileInitials: '',
};

export async function getSettings() {
  const { settings = {} } = await chrome.storage.local.get('settings');
  return { ...DEFAULT_SETTINGS, ...settings };
}

export async function saveSettings(partial) {
  const current = await getSettings();
  const next = { ...current, ...partial };
  await chrome.storage.local.set({ settings: next });
  return next;
}

export async function getApplications() {
  const { applications = [] } = await chrome.storage.local.get('applications');
  return applications;
}

export async function saveApplications(applications) {
  await chrome.storage.local.set({ applications });
}

/** @deprecated use getApplications */
export async function getSchedules() {
  return getApplications();
}

/** @deprecated use saveApplications */
export async function saveSchedules(applications) {
  return saveApplications(applications);
}

export async function getHistory() {
  const { history = [] } = await chrome.storage.local.get('history');
  return history;
}

export async function pushHistory(entry) {
  const history = await getHistory();
  history.unshift({ ...entry, id: crypto.randomUUID(), at: new Date().toISOString() });
  await chrome.storage.local.set({ history: history.slice(0, 50) });
}

export function createId() {
  return crypto.randomUUID();
}

export const DEFAULT_EXTENSION_PROFILE = {
  firstName: '',
  middleName: '',
  lastName: '',
  email: '',
  phoneNumber: '',
  linkedin: '',
  github: '',
  universityName: '',
  address: '',
  city: '',
  state: '',
  postcode: '',
  country: '',
  currentCompany: '',
};

export async function getExtensionProfile() {
  const { extensionProfile = {} } = await chrome.storage.local.get('extensionProfile');
  return { ...DEFAULT_EXTENSION_PROFILE, ...extensionProfile };
}

export async function saveExtensionProfile(partial) {
  const current = await getExtensionProfile();
  const next = { ...current, ...partial };
  await chrome.storage.local.set({ extensionProfile: next });
  return next;
}
