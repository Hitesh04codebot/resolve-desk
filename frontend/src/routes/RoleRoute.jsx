// Role-based route guard rendering a 403 screen when the user lacks permission.
// Wraps admin-only routes in App.jsx.
import { Link, Outlet } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export function RoleRoute({ roles }) {
  const { user } = useAuth();

  if (!user || !roles.includes(user.role)) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '48px 24px' }}>
        <ShieldAlert size={36} style={{ color: 'var(--color-danger)', marginBottom: 12 }} />
        <h2 style={{ fontSize: 18, marginBottom: 8 }}>You don&apos;t have access to this page</h2>
        <p style={{ color: 'var(--color-muted)', marginBottom: 16 }}>
          Your current role does not permit viewing this section.
        </p>
        <Link to="/dashboard" className="btn btn-secondary">
          Back to dashboard
        </Link>
      </div>
    );
  }

  return <Outlet />;
}
