// Admin category management page: list, create, and activate/deactivate categories.
// Guarded by RoleRoute(['admin']) in App.jsx.
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus } from 'lucide-react';
import { fetchCategories, createCategory, updateCategory } from '../api/categories';
import { getApiError } from '../api/client';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { SkeletonRows } from '../components/ui/Spinner';

export function Categories() {
  const [categories, setCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function loadCategories() {
    setIsLoading(true);
    fetchCategories(true)
      .then(setCategories)
      .catch((err) => toast.error(getApiError(err).message))
      .finally(() => setIsLoading(false));
  }

  useEffect(() => {
    loadCategories();
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await createCategory({ name, description });
      toast.success('Category created');
      setCreateOpen(false);
      setName('');
      setDescription('');
      loadCategories();
    } catch (err) {
      toast.error(getApiError(err).message);
    } finally {
      setSubmitting(false);
    }
  }

  async function toggleActive(cat) {
    try {
      await updateCategory(cat._id, { isActive: !cat.isActive });
      toast.success('Category updated');
      loadCategories();
    } catch (err) {
      toast.error(getApiError(err).message);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Categories</h1>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus size={16} />
          <span>New category</span>
        </Button>
      </div>

      {isLoading ? (
        <SkeletonRows count={5} />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Description</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((cat) => (
                <tr key={cat._id}>
                  <td>{cat.name}</td>
                  <td>{cat.description || '—'}</td>
                  <td>{cat.isActive ? 'Active' : 'Inactive'}</td>
                  <td>
                    <Button
                      variant="secondary"
                      style={{ height: 32 }}
                      onClick={() => toggleActive(cat)}
                    >
                      {cat.isActive ? 'Deactivate' : 'Activate'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal isOpen={createOpen} onClose={() => setCreateOpen(false)} title="Create category">
        <form onSubmit={handleCreate}>
          <Input
            id="cat-name"
            label="Name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Input
            id="cat-desc"
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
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
