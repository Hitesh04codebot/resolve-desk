// Main application shell with fixed left sidebar, top bar, responsive drawer, and Outlet.
// Wraps all authenticated routes in App.jsx.
import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Ticket,
  PlusCircle,
  Users,
  FolderKanban,
  Menu,
  LogOut,
  User as UserIcon,
  Headphones
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { Avatar } from '../components/ui/Avatar';
import { ROLE_LABELS } from '../utils/constants';

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isStaff = user?.role === 'agent' || user?.role === 'admin';
  const isAdmin = user?.role === 'admin';

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <div className="app-shell">
      {sidebarOpen && (
        <div
          className="sidebar-backdrop"
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`} aria-label="Sidebar navigation">
        <div className="sidebar-brand">
          <Headphones size={20} />
          <span>ResolveDesk</span>
        </div>

        <nav className="sidebar-nav">
          <NavLink
            to="/dashboard"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            onClick={() => setSidebarOpen(false)}
          >
            <LayoutDashboard size={18} />
            <span>Dashboard</span>
          </NavLink>

          <NavLink
            to="/tickets"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            onClick={() => setSidebarOpen(false)}
          >
            <Ticket size={18} />
            <span>{isStaff ? 'Tickets' : 'My tickets'}</span>
          </NavLink>

          <NavLink
            to="/tickets/new"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            onClick={() => setSidebarOpen(false)}
          >
            <PlusCircle size={18} />
            <span>New ticket</span>
          </NavLink>

          {isAdmin && (
            <>
              <div className="sidebar-section-label">Admin</div>
              <NavLink
                to="/admin/users"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={() => setSidebarOpen(false)}
              >
                <Users size={18} />
                <span>Users</span>
              </NavLink>
              <NavLink
                to="/admin/categories"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={() => setSidebarOpen(false)}
              >
                <FolderKanban size={18} />
                <span>Categories</span>
              </NavLink>
            </>
          )}
        </nav>

        <div className="sidebar-footer">
          <Avatar name={user?.name} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 500, color: '#FFFFFF', truncate: true }}>
              {user?.name}
            </div>
            <div style={{ fontSize: 12, color: '#94A3B8' }}>
              {ROLE_LABELS[user?.role] || user?.role}
            </div>
          </div>
        </div>
      </aside>

      <div className="main-wrapper">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="hamburger-btn"
              aria-label="Toggle navigation"
              onClick={() => setSidebarOpen((prev) => !prev)}
            >
              <Menu size={18} />
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <NavLink to="/profile" className="btn btn-ghost" style={{ height: 34 }}>
              <UserIcon size={16} />
              <span>Profile</span>
            </NavLink>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ height: 34 }}
              onClick={handleLogout}
            >
              <LogOut size={16} />
              <span>Sign out</span>
            </button>
          </div>
        </header>

        <main className="content-area">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
