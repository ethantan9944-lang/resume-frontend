import { fetchBidsByCompany } from './api.js';

const TEN_DAYS_MS = 10 * 24 * 60 * 60 * 1000;

export function normalizeJobTitle(title) {
  return String(title || '').trim().toLowerCase();
}

export function isWithin10Days(createdAt) {
  return Date.now() - new Date(createdAt).getTime() <= TEN_DAYS_MS;
}

export async function getCompanyRecentBids(companyName) {
  const bids = await fetchBidsByCompany(companyName);
  return bids.filter((bid) => isWithin10Days(bid.createdAt));
}

export async function getDuplicateTitleBids(companyName, jobTitle) {
  const bids = await fetchBidsByCompany(companyName);
  const normalized = normalizeJobTitle(jobTitle);
  return bids.filter((bid) => normalizeJobTitle(bid.jobTitle) === normalized);
}
