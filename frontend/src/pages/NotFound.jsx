// Fallback 404 page for unknown URLs.
// Rendered by App.jsx catch-all route.
import { Link } from 'react-router-dom';

export function NotFound() {
  return (
    <div className="auth-page">
      <div className="card" style={{ textAlign: 'center', maxWidth: 420, width: '100%' }}>
        <h1 style={{ fontSize: 24, fontWeight: 600, marginBottom: 8 }}>Page not found</h1>
        <p style={{ color: 'var(--color-muted)', marginBottom: 20 }}>
          The page you are looking for does not exist.
        </p>
        <Link to="/dashboard" className="btn btn-primary">
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
