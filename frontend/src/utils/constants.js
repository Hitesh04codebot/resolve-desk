// Frontend constants for status/priority labels, badge colours, and SLA targets.
// Imported by Badge, TicketCreate, TicketFilters, and Dashboard.

export const STATUS_META = {
  open: { label: 'Open', color: '#2563EB', bg: '#DBEAFE' },
  in_progress: { label: 'In progress', color: '#B45309', bg: '#FEF3C7' },
  on_hold: { label: 'On hold', color: '#475569', bg: '#E2E8F0' },
  resolved: { label: 'Resolved', color: '#15803D', bg: '#DCFCE7' },
  closed: { label: 'Closed', color: '#334155', bg: '#F1F5F9' }
};

export const PRIORITY_META = {
  low: { label: 'Low', color: '#475569', bg: '#F1F5F9' },
  medium: { label: 'Medium', color: '#2563EB', bg: '#DBEAFE' },
  high: { label: 'High', color: '#C2410C', bg: '#FFEDD5' },
  urgent: { label: 'Urgent', color: '#B91C1C', bg: '#FEE2E2' }
};

export const SLA_HOURS_BY_PRIORITY = {
  urgent: 8,
  high: 24,
  medium: 48,
  low: 72
};

export const ROLE_LABELS = {
  requester: 'Requester',
  agent: 'Agent',
  admin: 'Admin'
};
