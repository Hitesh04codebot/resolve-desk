// Admin user management page: list, search, create user with role, and toggle role/active status.
// Guarded by RoleRoute(['admin']) in App.jsx.
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { UserPlus } from 'lucide-react';
import { fetchUsers, createUser, updateUser } from '../api/users';
import { getApiError } from '../api/client';
import { useAuth } from '../hooks/useAuth';
import { useDebounce } from '../hooks/useDebounce';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Modal } from '../components/ui/Modal';
import { Pagination } from '../components/ui/Pagination';
import { SkeletonRows } from '../components/ui/Spinner';
import { ROLE_LABELS } from '../utils/constants';

export function Users() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 400);
  const [page, setPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const [formState, setFormState] = useState({ name: '', email: '', password: '', role: 'agent' });
  const [submitting, setSubmitting] = useState(false);

  const loadUsers = useCallback(() => {
    setIsLoading(true);
    fetchUsers({ q: debouncedSearch || undefined, page, limit: 10 })
      .then((res) => {
        setUsers(res.users);
        setMeta(res.meta);
      })
      .catch((err) => toast.error(getApiError(err).message))
      .finally(() => setIsLoading(false));
  }, [debouncedSearch, page]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  async function handleCreateUser(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await createUser(formState);
      toast.success('User created');
      setCreateOpen(false);
      setFormState({ name: '', email: '', password: '', role: 'agent' });
      loadUsers();
    } catch (err) {
      toast.error(getApiError(err).message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdate(id, patch) {
    try {
      await updateUser(id, patch);
      toast.success('User updated');
      loadUsers();
    } catch (err) {
      toast.error(getApiError(err).message);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Users</h1>
        <Button onClick={() => setCreateOpen(true)}>
          <UserPlus size={16} />
          <span>New user</span>
        </Button>
      </div>

      <div className="card" style={{ marginBottom: 16, padding: 16 }}>
        <input
          type="search"
          aria-label="Search users"
          className="form-input"
          style={{ maxWidth: 280, height: 36 }}
          placeholder="Search name or email..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
      </div>

      {isLoading ? (
        <SkeletonRows count={5} />
      ) : (
        <>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const isSelf = String(u._id) === String(currentUser?._id);
                  return (
                    <tr key={u._id}>
                      <td>{u.name}</td>
                      <td>{u.email}</td>
                      <td>
                        <select
                          aria-label={`Role for ${u.name}`}
                          className="form-select"
                          style={{ width: 130, height: 32 }}
                          value={u.role}
                          disabled={isSelf}
                          onChange={(e) => handleUpdate(u._id, { role: e.target.value })}
                        >
                          <option value="requester">{ROLE_LABELS.requester}</option>
                          <option value="agent">{ROLE_LABELS.agent}</option>
                          <option value="admin">{ROLE_LABELS.admin}</option>
                        </select>
                      </td>
                      <td>{u.isActive ? 'Active' : 'Disabled'}</td>
                      <td>
                        <Button
                          variant="secondary"
                          style={{ height: 32 }}
                          disabled={isSelf}
                          onClick={() => handleUpdate(u._id, { isActive: !u.isActive })}
                        >
                          {u.isActive ? 'Deactivate' : 'Activate'}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            total={meta.total}
            limit={meta.limit}
            onPageChange={setPage}
          />
        </>
      )}

      <Modal isOpen={createOpen} onClose={() => setCreateOpen(false)} title="Create user">
        <form onSubmit={handleCreateUser}>
          <Input
            id="new-user-name"
            label="Name"
            required
            value={formState.name}
            onChange={(e) => setFormState((s) => ({ ...s, name: e.target.value }))}
          />
          <Input
            id="new-user-email"
            type="email"
            label="Email"
            required
            value={formState.email}
            onChange={(e) => setFormState((s) => ({ ...s, email: e.target.value }))}
          />
          <Input
            id="new-user-password"
            type="password"
            label="Password"
            required
            value={formState.password}
            onChange={(e) => setFormState((s) => ({ ...s, password: e.target.value }))}
          />
          <Select
            id="new-user-role"
            label="Role"
            value={formState.role}
            onChange={(e) => setFormState((s) => ({ ...s, role: e.target.value }))}
          >
            <option value="requester">Requester</option>
            <option value="agent">Agent</option>
            <option value="admin">Admin</option>
          </Select>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={submitting}>
              Create
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
