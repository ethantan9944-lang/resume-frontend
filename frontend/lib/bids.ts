export const BID_STATUSES = ['pending', 'got_response', 'interviewing', 'completed', 'rejected'] as const;
export type BidStatus = (typeof BID_STATUSES)[number];

export const BID_STATUS_LABELS: Record<BidStatus, string> = {
  pending: 'Pending',
  got_response: 'Got response',
  interviewing: 'Interviewing',
  completed: 'Completed',
  rejected: 'Rejected',
};
