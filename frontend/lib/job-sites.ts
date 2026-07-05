import api from './api';

export const OTHER_JOB_SITE = 'Other';

export interface JobSiteSettings {
  options: string[];
  lastJobSite: string;
}

export function formatJobSiteNote(jobSite: string): string {
  return `Job site: ${jobSite.trim()}`;
}

export function resolveJobSiteSelection(selected: string, otherValue: string): string {
  if (selected === OTHER_JOB_SITE) {
    return otherValue.trim();
  }
  return selected.trim();
}

export async function fetchJobSiteSettings(): Promise<JobSiteSettings> {
  const res = await api.get('/users/settings/job-sites');
  return res.data;
}

export async function saveJobSitePreferences(params: {
  lastJobSite: string;
  addCustomSite?: string;
}): Promise<JobSiteSettings> {
  const res = await api.post('/users/settings/job-sites', params);
  return res.data;
}

export async function matchJobSiteInput(input: string): Promise<string | null> {
  const trimmed = input.trim();
  if (trimmed.length < 2) return null;

  const res = await api.post('/users/settings/job-sites/match', { input: trimmed });
  return res.data?.match || null;
}
