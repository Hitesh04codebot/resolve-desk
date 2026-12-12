// Ticket creation page with live SLA hint and active category dropdown.
// Redirects to the new ticket's detail page on success.
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { fetchCategories } from '../api/categories';
import { createTicket } from '../api/tickets';
import { getApiError } from '../api/client';
import { createTicketSchema } from '../schemas/ticket.schemas';
import { SLA_HOURS_BY_PRIORITY } from '../utils/constants';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Textarea } from '../components/ui/Textarea';
import { Button } from '../components/ui/Button';

export function TicketCreate() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);

  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(createTicketSchema),
    mode: 'onBlur',
    defaultValues: { priority: 'medium', category: '' }
  });

  const selectedPriority = watch('priority');
  const slaHours = SLA_HOURS_BY_PRIORITY[selectedPriority] || 48;

  useEffect(() => {
    fetchCategories(false)
      .then(setCategories)
      .catch(() => toast.error('Could not load categories'));
  }, []);

  async function onSubmit(values) {
    try {
      const ticket = await createTicket(values);
      toast.success(`Ticket ${ticket.code} created`);
      navigate(`/tickets/${ticket._id}`);
    } catch (err) {
      const apiErr = getApiError(err);
      if (apiErr.details?.length) {
        apiErr.details.forEach((d) => setError(d.field, { message: d.message }));
      } else {
        toast.error(apiErr.message);
      }
    }
  }

  return (
    <div style={{ maxWidth: 680 }}>
      <div className="page-header">
        <h1 className="page-title">New ticket</h1>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <Input
            id="title"
            label="Title"
            placeholder="Brief summary of the issue"
            error={errors.title?.message}
            {...register('title')}
          />

          <div className="two-col-grid" style={{ marginBottom: 0 }}>
            <Select
              id="category"
              label="Category"
              error={errors.category?.message}
              {...register('category')}
            >
              <option value="">Select a category</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                </option>
              ))}
            </Select>

            <Select
              id="priority"
              label="Priority"
              helper={`${selectedPriority[0].toUpperCase()}${selectedPriority.slice(1)} priority — target resolution within ${slaHours} hours`}
              error={errors.priority?.message}
              {...register('priority')}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </Select>
          </div>

          <Textarea
            id="description"
            label="Description"
            placeholder="Include steps to reproduce, error messages, or relevant details"
            error={errors.description?.message}
            {...register('description')}
          />

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <Button type="button" variant="secondary" onClick={() => navigate('/tickets')}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSubmitting}>
              Submit ticket
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
