import { fetchJobSiteSettings, matchJobSiteInput, saveJobSitePreferences } from './api.js';

export const OTHER_JOB_SITE = 'Other';

export function formatJobSiteNote(jobSite) {
  return `Job site: ${jobSite.trim()}`;
}

export function resolveJobSiteSelection(selected, otherValue) {
  if (selected === OTHER_JOB_SITE) {
    return otherValue.trim();
  }
  return selected.trim();
}

export async function getJobSiteSettings() {
  return fetchJobSiteSettings();
}

export { fetchJobSiteSettings, matchJobSiteInput, saveJobSitePreferences };
