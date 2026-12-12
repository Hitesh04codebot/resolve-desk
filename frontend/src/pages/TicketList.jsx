// Ticket list page with debounced search, URL-synced filters, sort, pagination, and responsive cards.
// Uses useTickets() with AbortController and role-aware filter options.
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PlusCircle, Ticket as TicketIcon } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useDebounce } from '../hooks/useDebounce';
import { useTickets } from '../hooks/useTickets';
import { fetchCategories } from '../api/categories';
import { fetchAgents } from '../api/users';
import { StatusBadge, PriorityBadge, OverdueBadge } from '../components/ui/Badge';
import { SkeletonRows } from '../components/ui/Spinner';
import { EmptyState } from '../components/ui/EmptyState';
import { Pagination } from '../components/ui/Pagination';
import { Button } from '../components/ui/Button';
import { formatDateTime } from '../utils/format';

export function TicketList() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const isStaff = user?.role === 'agent' || user?.role === 'admin';

  const [searchInput, setSearchInput] = useState(searchParams.get('q') || '');
  const debouncedSearch = useDebounce(searchInput, 400);
  const [categories, setCategories] = useState([]);
  const [agents, setAgents] = useState([]);

  useEffect(() => {
    fetchCategories(false).then(setCategories).catch(() => {});
    if (isStaff) {
      fetchAgents().then(setAgents).catch(() => {});
    }
  }, [isStaff]);

  useEffect(() => {
    const next = new URLSearchParams(searchParams);
    if (debouncedSearch) next.set('q', debouncedSearch);
    else next.delete('q');
    next.set('page', '1');
    setSearchParams(next, { replace: true });
  }, [debouncedSearch]);

  const filters = useMemo(() => {
    const obj = {
      page: Number(searchParams.get('page')) || 1,
      limit: Number(searchParams.get('limit')) || 10,
      sort: searchParams.get('sort') || '-createdAt'
    };
    for (const key of ['q', 'status', 'priority', 'category', 'assignee', 'overdue']) {
      const val = searchParams.get(key);
      if (val) obj[key] = val;
    }
    return obj;
  }, [searchParams]);

  const { tickets, meta, isLoading, error, refetch } = useTickets(filters);

  function updateFilter(key, value) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.set('page', '1');
    setSearchParams(next);
  }

  function clearFilters() {
    setSearchInput('');
    setSearchParams({});
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{isStaff ? 'Tickets' : 'My tickets'}</h1>
        <Link to="/tickets/new" className="btn btn-primary">
          <PlusCircle size={16} />
          <span>New ticket</span>
        </Link>
      </div>

      <div className="card" style={{ marginBottom: 16, padding: 16 }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            type="search"
            aria-label="Search tickets"
            className="form-input"
            style={{ width: 220, height: 36 }}
            placeholder="Search title or RD-0007..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />

          <select
            aria-label="Filter by status"
            className="form-select"
            style={{ width: 140, height: 36 }}
            value={searchParams.get('status') || ''}
            onChange={(e) => updateFilter('status', e.target.value)}
          >
            <option value="">All statuses</option>
            <option value="open">Open</option>
            <option value="in_progress">In progress</option>
            <option value="on_hold">On hold</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </select>

          <select
            aria-label="Filter by priority"
            className="form-select"
            style={{ width: 130, height: 36 }}
            value={searchParams.get('priority') || ''}
            onChange={(e) => updateFilter('priority', e.target.value)}
          >
            <option value="">All priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          <select
            aria-label="Filter by category"
            className="form-select"
            style={{ width: 150, height: 36 }}
            value={searchParams.get('category') || ''}
            onChange={(e) => updateFilter('category', e.target.value)}
          >
            <option value="">All categories</option>
            {categories.map((cat) => (
              <option key={cat._id} value={cat._id}>
                {cat.name}
              </option>
            ))}
          </select>

          {isStaff && (
            <select
              aria-label="Filter by assignee"
              className="form-select"
              style={{ width: 160, height: 36 }}
              value={searchParams.get('assignee') || ''}
              onChange={(e) => updateFilter('assignee', e.target.value)}
            >
              <option value="">All assignees</option>
              <option value="me">Assigned to me</option>
              <option value="unassigned">Unassigned</option>
              {agents.map((ag) => (
                <option key={ag._id} value={ag._id}>
                  {ag.name}
                </option>
              ))}
            </select>
          )}

          <select
            aria-label="Sort tickets"
            className="form-select"
            style={{ width: 150, height: 36 }}
            value={filters.sort}
            onChange={(e) => updateFilter('sort', e.target.value)}
          >
            <option value="-createdAt">Newest</option>
            <option value="createdAt">Oldest</option>
            <option value="dueAt">Due soonest</option>
            <option value="-updatedAt">Recently updated</option>
            <option value="-priority">Priority</option>
          </select>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
            <input
              type="checkbox"
              checked={searchParams.get('overdue') === 'true'}
              onChange={(e) => updateFilter('overdue', e.target.checked ? 'true' : '')}
            />
            Overdue
          </label>

          <Button variant="ghost" style={{ height: 36 }} onClick={clearFilters}>
            Clear filters
          </Button>
        </div>
      </div>

      {isLoading ? (
        <SkeletonRows count={6} />
      ) : error ? (
        <div className="card" style={{ textAlign: 'center', padding: 32 }}>
          <p style={{ color: 'var(--color-danger)', marginBottom: 12 }}>{error.message}</p>
          <Button variant="secondary" onClick={refetch}>
            Retry
          </Button>
        </div>
      ) : tickets.length === 0 ? (
        <EmptyState
          icon={TicketIcon}
          title={
            Object.keys(filters).length > 3
              ? 'No tickets match your filters'
              : "You haven't raised any tickets yet"
          }
          action={
            Object.keys(filters).length > 3 ? (
              <Button variant="secondary" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : (
              <Link to="/tickets/new" className="btn btn-primary">
                Raise a ticket
              </Link>
            )
          }
        />
      ) : (
        <>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Ticket</th>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Assignee</th>
                  <th>Due</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {tickets.map((ticket) => (
                  <tr key={ticket._id}>
                    <td>
                      <Link to={`/tickets/${ticket._id}`} className="mono">
                        {ticket.code}
                      </Link>
                    </td>
                    <td>{ticket.title}</td>
                    <td>{ticket.category?.name || '—'}</td>
                    <td>
                      <PriorityBadge priority={ticket.priority} />
                    </td>
                    <td>
                      <StatusBadge status={ticket.status} />
                      {ticket.isOverdue && (
                        <span style={{ marginLeft: 6 }}>
                          <OverdueBadge />
                        </span>
                      )}
                    </td>
                    <td>{ticket.assignee?.name || 'Unassigned'}</td>
                    <td>{formatDateTime(ticket.dueAt)}</td>
                    <td>{formatDateTime(ticket.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mobile-cards">
            {tickets.map((ticket) => (
              <div key={ticket._id} className="card" style={{ padding: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <Link to={`/tickets/${ticket._id}`} className="mono" style={{ fontWeight: 600 }}>
                    {ticket.code}
                  </Link>
                  <StatusBadge status={ticket.status} />
                </div>
                <div style={{ fontWeight: 500, marginBottom: 8 }}>{ticket.title}</div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <PriorityBadge priority={ticket.priority} />
                  {ticket.isOverdue && <OverdueBadge />}
                  <span style={{ fontSize: 12, color: 'var(--color-muted)' }}>
                    Due {formatDateTime(ticket.dueAt)}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            total={meta.total}
            limit={meta.limit}
            onPageChange={(nextPage) => updateFilter('page', String(nextPage))}
            onLimitChange={(nextLimit) => updateFilter('limit', String(nextLimit))}
          />
        </>
      )}
    </div>
  );
}
