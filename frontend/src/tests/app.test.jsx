// Frontend component and route guard tests using Vitest and React Testing Library.
// Covers T-FE-01, T-FE-03, T-FE-04, and T-FE-11.
import { describe, expect, test, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { Login } from '../pages/Login';
import { ProtectedRoute } from '../routes/ProtectedRoute';
import { RoleRoute } from '../routes/RoleRoute';
import { StatusBadge, PriorityBadge } from '../components/ui/Badge';

describe('Frontend components and guards', () => {
  test('T-FE-01: Login form shows validation errors on empty submit without calling login', async () => {
    const loginMock = vi.fn();
    render(
      <AuthContext.Provider value={{ user: null, isLoading: false, login: loginMock }}>
        <MemoryRouter>
          <Login />
        </MemoryRouter>
      </AuthContext.Provider>
    );

    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByText(/valid email/i)).toBeInTheDocument();
    expect(loginMock).not.toHaveBeenCalled();
  });

  test('T-FE-03: ProtectedRoute redirects signed-out user to /login', () => {
    render(
      <AuthContext.Provider value={{ user: null, isLoading: false }}>
        <MemoryRouter initialEntries={['/tickets']}>
          <Routes>
            <Route path="/login" element={<div>Login Screen</div>} />
            <Route element={<ProtectedRoute />}>
              <Route path="/tickets" element={<div>Tickets</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    );

    expect(screen.getByText('Login Screen')).toBeInTheDocument();
  });

  test('T-FE-04: RoleRoute renders forbidden screen for requester on admin route', () => {
    render(
      <AuthContext.Provider value={{ user: { _id: '1', role: 'requester' }, isLoading: false }}>
        <MemoryRouter initialEntries={['/admin/users']}>
          <Routes>
            <Route element={<RoleRoute roles={['admin']} />}>
              <Route path="/admin/users" element={<div>Admin Users</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    );

    expect(screen.getByText(/don't have access/i)).toBeInTheDocument();
  });

  test('T-FE-11: StatusBadge and PriorityBadge render expected text', () => {
    render(
      <div>
        <StatusBadge status="in_progress" />
        <PriorityBadge priority="urgent" />
      </div>
    );

    expect(screen.getByText('In progress')).toBeInTheDocument();
    expect(screen.getByText('Urgent')).toBeInTheDocument();
  });
});
