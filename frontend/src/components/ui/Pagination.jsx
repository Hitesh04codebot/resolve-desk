// Pagination bar with page size selector (10/20/50) and previous/next controls.
// Used at the bottom of TicketList and Users pages.
import { Button } from './Button';

export function Pagination({ page, totalPages, total, limit, onPageChange, onLimitChange }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 16,
        gap: 12,
        flexWrap: 'wrap'
      }}
    >
      <div style={{ fontSize: 13, color: 'var(--color-muted)' }}>
        Showing page {page} of {totalPages} ({total} total)
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {onLimitChange && (
          <select
            aria-label="Rows per page"
            className="form-select"
            style={{ width: 88, height: 34 }}
            value={limit}
            onChange={(e) => onLimitChange(Number(e.target.value))}
          >
            <option value={10}>10 / pg</option>
            <option value={20}>20 / pg</option>
            <option value={50}>50 / pg</option>
          </select>
        )}
        <Button
          variant="secondary"
          style={{ height: 34 }}
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </Button>
        <Button
          variant="secondary"
          style={{ height: 34 }}
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
