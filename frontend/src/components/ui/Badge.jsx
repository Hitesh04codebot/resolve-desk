// Status, priority, and overdue badges with consistent accessible colour pairs and text.
// Used in TicketTable, TicketDetail, and Dashboard.
import { PRIORITY_META, STATUS_META } from '../../utils/constants';

export function StatusBadge({ status }) {
  const meta = STATUS_META[status] || { label: status, color: '#334155', bg: '#F1F5F9' };
  return (
    <span className="badge" style={{ color: meta.color, backgroundColor: meta.bg }}>
      {meta.label}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const meta = PRIORITY_META[priority] || { label: priority, color: '#475569', bg: '#F1F5F9' };
  return (
    <span className="badge" style={{ color: meta.color, backgroundColor: meta.bg }}>
      {meta.label}
    </span>
  );
}

export function OverdueBadge() {
  return (
    <span
      className="badge"
      style={{ color: 'var(--color-danger)', backgroundColor: 'var(--color-danger-soft)' }}
    >
      Overdue
    </span>
  );
}
