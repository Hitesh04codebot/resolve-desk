// Role-aware dashboard showing summary stat cards, breakdowns, and recent/needs-attention tickets.
// Clicking any stat card navigates to /tickets with the corresponding filter.
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PlusCircle } from 'lucide-react';
import { fetchDashboardStats } from '../api/dashboard';
import { getApiError } from '../api/client';
import { useAuth } from '../hooks/useAuth';
import { StatusBadge, PriorityBadge, OverdueBadge } from '../components/ui/Badge';
import { SkeletonRows } from '../components/ui/Spinner';
import { Button } from '../components/ui/Button';
import { STATUS_META, PRIORITY_META } from '../utils/constants';
import { formatDateTime } from '../utils/format';

export function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const isStaff = user?.role === 'agent' || user?.role === 'admin';

  function loadStats() {
    setIsLoading(true);
    setError(null);
    fetchDashboardStats()
      .then(setStats)
      .catch((err) => setError(getApiError(err)))
      .finally(() => setIsLoading(false));
  }

  useEffect(() => {
    loadStats();
  }, []);

  if (isLoading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
        </div>
        <SkeletonRows count={6} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: 32 }}>
        <p style={{ color: 'var(--color-danger)', marginBottom: 12 }}>{error.message}</p>
        <Button variant="secondary" onClick={loadStats}>
          Retry
        </Button>
      </div>
    );
  }

  if (!isStaff) {
    const byStatus = stats?.byStatus || {};
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
          <Link to="/tickets/new" className="btn btn-primary">
            <PlusCircle size={16} />
            <span>Raise a ticket</span>
          </Link>
        </div>

        <div className="stat-grid">
          {['open', 'in_progress', 'resolved', 'closed'].map((status) => (
            <div
              key={status}
              className="stat-card"
              onClick={() => navigate(`/tickets?status=${status}`)}
            >
              <div className="stat-label">{STATUS_META[status].label}</div>
              <div className="stat-value">{byStatus[status] || 0}</div>
            </div>
          ))}
        </div>

        <div className="card">
          <h2 className="section-title">Recent tickets</h2>
          {stats?.recent?.length ? (
            <div className="table-wrap" style={{ border: 'none' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Ticket</th>
                    <th>Title</th>
                    <th>Status</th>
                    <th>Priority</th>
                    <th>Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recent.map((ticket) => (
                    <tr key={ticket._id}>
                      <td>
                        <Link to={`/tickets/${ticket._id}`} className="mono">
                          {ticket.code}
                        </Link>
                      </td>
                      <td>{ticket.title}</td>
                      <td>
                        <StatusBadge status={ticket.status} />
                      </td>
                      <td>
                        <PriorityBadge priority={ticket.priority} />
                      </td>
                      <td>{formatDateTime(ticket.updatedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p style={{ color: 'var(--color-muted)' }}>You haven&apos;t raised any tickets yet.</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        {user?.role === 'admin' && typeof stats?.avgResolutionHours === 'number' && (
          <div style={{ fontSize: 13, color: 'var(--color-muted)' }}>
            Avg resolution (30d): <strong>{stats.avgResolutionHours}h</strong>
          </div>
        )}
      </div>

      <div className="stat-grid">
        <div className="stat-card" onClick={() => navigate('/tickets?assignee=unassigned')}>
          <div className="stat-label">Unassigned</div>
          <div className="stat-value">{stats?.unassigned || 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tickets?assignee=me')}>
          <div className="stat-label">Assigned to me</div>
          <div className="stat-value">{stats?.assignedToMe || 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tickets?overdue=true')}>
          <div className="stat-label">Overdue</div>
          <div className="stat-value" style={{ color: 'var(--color-danger)' }}>
            {stats?.overdue || 0}
          </div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tickets?status=open')}>
          <div className="stat-label">Open total</div>
          <div className="stat-value">{stats?.byStatus?.open || 0}</div>
        </div>
      </div>

      <div className="two-col-grid">
        <div className="card">
          <h2 className="section-title">By status</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {Object.entries(STATUS_META).map(([key, meta]) => (
              <div key={key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <StatusBadge status={key} />
                <strong>{stats?.byStatus?.[key] || 0}</strong>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h2 className="section-title">Active by priority</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {Object.entries(PRIORITY_META).map(([key]) => (
              <div key={key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <PriorityBadge priority={key} />
                <strong>{stats?.byPriority?.[key] || 0}</strong>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className="section-title">Needs attention</h2>
        {stats?.needsAttention?.length ? (
          <div className="table-wrap" style={{ border: 'none' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Ticket</th>
                  <th>Title</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Due</th>
                </tr>
              </thead>
              <tbody>
                {stats.needsAttention.map((ticket) => (
                  <tr key={ticket._id}>
                    <td>
                      <Link to={`/tickets/${ticket._id}`} className="mono">
                        {ticket.code}
                      </Link>
                    </td>
                    <td>{ticket.title}</td>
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
                    <td>{formatDateTime(ticket.dueAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p style={{ color: 'var(--color-muted)' }}>No overdue or unassigned urgent tickets.</p>
        )}
      </div>
    </div>
  );
}
