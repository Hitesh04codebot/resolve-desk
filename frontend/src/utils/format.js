// Date and relative time formatting helpers using date-fns.
// Used by TicketTable, TicketDetail, CommentThread, and ActivityTimeline.
import { format, formatDistanceToNow } from 'date-fns';

export function formatDateTime(value) {
  if (!value) return '—';
  return format(new Date(value), 'MMM d, yyyy HH:mm');
}

export function formatRelativeTime(value) {
  if (!value) return '—';
  return formatDistanceToNow(new Date(value), { addSuffix: true });
}
