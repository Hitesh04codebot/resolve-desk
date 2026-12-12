// Ticket detail page with conversation thread, activity timeline, metadata panel, and allowedActions buttons.
// Renders action buttons strictly from backend-computed ticket.allowedActions.
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { Trash2, Lock } from 'lucide-react';
import {
  fetchTicket,
  fetchComments,
  addComment,
  deleteComment,
  fetchActivity,
  assignTicket,
  transitionTicketStatus,
  deleteTicket
} from '../api/tickets';
import { fetchAgents } from '../api/users';
import { getApiError } from '../api/client';
import { useAuth } from '../hooks/useAuth';
import { commentSchema } from '../schemas/ticket.schemas';
import { StatusBadge, PriorityBadge, OverdueBadge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Textarea } from '../components/ui/Textarea';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { SkeletonRows } from '../components/ui/Spinner';
import { formatDateTime, formatRelativeTime } from '../utils/format';

export function TicketDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isStaff = user?.role === 'agent' || user?.role === 'admin';
  const isAdmin = user?.role === 'admin';

  const [ticket, setTicket] = useState(null);
  const [comments, setComments] = useState([]);
  const [activity, setActivity] = useState([]);
  const [agents, setAgents] = useState([]);
  const [activeTab, setActiveTab] = useState('conversation');
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [noteModal, setNoteModal] = useState({ open: false, targetStatus: '', title: '' });
  const [statusNote, setStatusNote] = useState('');
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmCode, setDeleteConfirmCode] = useState('');
  const [actionPending, setActionPending] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(commentSchema),
    defaultValues: { body: '', isInternal: false }
  });

  const loadAll = useCallback(async () => {
    setIsLoading(true);
    setNotFound(false);
    try {
      const [ticketData, commentsData, activityData] = await Promise.all([
        fetchTicket(id),
        fetchComments(id),
        fetchActivity(id)
      ]);
      setTicket(ticketData);
      setComments(commentsData);
      setActivity(activityData);
      if (isStaff) {
        fetchAgents().then(setAgents).catch(() => {});
      }
    } catch (err) {
      const apiErr = getApiError(err);
      if (apiErr.code === 'NOT_FOUND') {
        setNotFound(true);
      } else {
        toast.error(apiErr.message);
      }
    } finally {
      setIsLoading(false);
    }
  }, [id, isStaff]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function onCommentSubmit(values) {
    try {
      await addComment(id, values);
      reset({ body: '', isInternal: false });
      toast.success(values.isInternal ? 'Internal note added' : 'Reply added');
      loadAll();
    } catch (err) {
      toast.error(getApiError(err).message);
    }
  }

  async function handleAssign(assigneeId) {
    setActionPending(true);
    try {
      await assignTicket(id, assigneeId);
      toast.success('Assignee updated');
      loadAll();
    } catch (err) {
      const apiErr = getApiError(err);
      toast.error(apiErr.message);
      if (apiErr.code === 'STALE_STATE') loadAll();
    } finally {
      setActionPending(false);
    }
  }

  async function handleTransition(targetStatus, note = '') {
    setActionPending(true);
    try {
      await transitionTicketStatus(id, { status: targetStatus, note });
      toast.success('Status updated');
      setNoteModal({ open: false, targetStatus: '', title: '' });
      setStatusNote('');
      loadAll();
    } catch (err) {
      const apiErr = getApiError(err);
      toast.error(apiErr.message);
      if (apiErr.code === 'STALE_STATE' || apiErr.code === 'INVALID_TRANSITION') {
        loadAll();
      }
    } finally {
      setActionPending(false);
    }
  }

  async function handleDeleteTicket() {
    setActionPending(true);
    try {
      await deleteTicket(id);
      toast.success(`Ticket ${ticket.code} deleted`);
      navigate('/tickets');
    } catch (err) {
      toast.error(getApiError(err).message);
    } finally {
      setActionPending(false);
    }
  }

  async function handleDeleteComment(commentId) {
    try {
      await deleteComment(commentId);
      toast.success('Comment deleted');
      loadAll();
    } catch (err) {
      toast.error(getApiError(err).message);
    }
  }

  if (isLoading) return <SkeletonRows count={8} />;

  if (notFound || !ticket) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: 48 }}>
        <h2 style={{ fontSize: 18, marginBottom: 8 }}>Ticket not found</h2>
        <p style={{ color: 'var(--color-muted)', marginBottom: 16 }}>
          This ticket does not exist or you do not have access to it.
        </p>
        <Link to="/tickets" className="btn btn-secondary">
          Back to tickets
        </Link>
      </div>
    );
  }

  const actions = ticket.allowedActions || [];

  return (
    <div>
      <div style={{ marginBottom: 12, fontSize: 13 }}>
        <Link to="/tickets">Tickets</Link> / <span className="mono">{ticket.code}</span>
      </div>

      <div className="page-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
            <span className="mono" style={{ fontWeight: 600, color: 'var(--color-muted)' }}>
              {ticket.code}
            </span>
            <StatusBadge status={ticket.status} />
            <PriorityBadge priority={ticket.priority} />
            {ticket.isOverdue && <OverdueBadge />}
          </div>
          <h1 className="page-title">{ticket.title}</h1>
        </div>
      </div>

      <div className="detail-layout">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <h2 className="section-title">Description</h2>
            <p style={{ whiteSpace: 'pre-wrap' }}>{ticket.description}</p>
          </div>

          <div className="card">
            <div style={{ display: 'flex', gap: 8, borderBottom: '1px solid var(--color-border)', paddingBottom: 12, marginBottom: 16 }}>
              <Button
                variant={activeTab === 'conversation' ? 'primary' : 'ghost'}
                style={{ height: 34 }}
                onClick={() => setActiveTab('conversation')}
              >
                Conversation ({comments.length})
              </Button>
              <Button
                variant={activeTab === 'activity' ? 'primary' : 'ghost'}
                style={{ height: 34 }}
                onClick={() => setActiveTab('activity')}
              >
                Activity ({activity.length})
              </Button>
            </div>

            {activeTab === 'conversation' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {comments.length === 0 ? (
                  <p style={{ color: 'var(--color-muted)' }}>No comments yet.</p>
                ) : (
                  comments.map((comment) => {
                    const canDelete = isAdmin || String(comment.author?._id) === String(user?._id);
                    return (
                      <div
                        key={comment._id}
                        style={{
                          padding: 12,
                          borderRadius: 8,
                          border: '1px solid var(--color-border)',
                          backgroundColor: comment.isInternal ? '#FEFCE8' : 'var(--color-bg)'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                            <strong>{comment.author?.name || 'Unknown'}</strong>
                            {comment.isInternal && (
                              <span className="badge" style={{ backgroundColor: '#FEF08A', color: '#854D0E' }}>
                                <Lock size={12} /> Internal note
                              </span>
                            )}
                            <span style={{ color: 'var(--color-muted)' }}>
                              {formatRelativeTime(comment.createdAt)}
                            </span>
                          </div>
                          {canDelete && (
                            <button
                              type="button"
                              className="btn btn-ghost"
                              style={{ height: 28, padding: '0 6px' }}
                              aria-label="Delete comment"
                              onClick={() => handleDeleteComment(comment._id)}
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                        <p style={{ whiteSpace: 'pre-wrap' }}>{comment.body}</p>
                      </div>
                    );
                  })
                )}

                {actions.includes('comment') && (
                  <form onSubmit={handleSubmit(onCommentSubmit)} style={{ marginTop: 12 }}>
                    <Textarea
                      id="comment-body"
                      label="Add a reply"
                      placeholder="Write your message..."
                      error={errors.body?.message}
                      {...register('body')}
                    />
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      {isStaff ? (
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                          <input type="checkbox" {...register('isInternal')} />
                          Internal note (staff only)
                        </label>
                      ) : (
                        <span />
                      )}
                      <Button type="submit" isLoading={isSubmitting}>
                        Post
                      </Button>
                    </div>
                  </form>
                )}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {activity.map((entry) => (
                  <div key={entry._id} style={{ fontSize: 13, paddingBottom: 8, borderBottom: '1px solid var(--color-border)' }}>
                    <strong>{entry.actor?.name || 'System'}</strong>{' '}
                    <span>{entry.action.replace('_', ' ')}</span>
                    {entry.from && entry.to ? ` (${entry.from} → ${entry.to})` : entry.to ? ` (${entry.to})` : ''}
                    {entry.note && <div style={{ color: 'var(--color-muted)', marginTop: 4 }}>Note: {entry.note}</div>}
                    <div style={{ fontSize: 12, color: 'var(--color-muted)', marginTop: 2 }}>
                      {formatDateTime(entry.createdAt)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <aside style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <h2 className="section-title">Details</h2>
            <dl style={{ display: 'grid', gridTemplateColumns: '100px 1fr', gap: '8px 12px', margin: 0, fontSize: 13 }}>
              <dt style={{ color: 'var(--color-muted)' }}>Requester</dt>
              <dd style={{ margin: 0 }}>{ticket.requester?.name}</dd>
              <dt style={{ color: 'var(--color-muted)' }}>Assignee</dt>
              <dd style={{ margin: 0 }}>{ticket.assignee?.name || 'Unassigned'}</dd>
              <dt style={{ color: 'var(--color-muted)' }}>Category</dt>
              <dd style={{ margin: 0 }}>{ticket.category?.name}</dd>
              <dt style={{ color: 'var(--color-muted)' }}>Created</dt>
              <dd style={{ margin: 0 }}>{formatDateTime(ticket.createdAt)}</dd>
              <dt style={{ color: 'var(--color-muted)' }}>Due</dt>
              <dd style={{ margin: 0 }}>{formatDateTime(ticket.dueAt)}</dd>
              {ticket.resolvedAt && (
                <>
                  <dt style={{ color: 'var(--color-muted)' }}>Resolved</dt>
                  <dd style={{ margin: 0 }}>{formatDateTime(ticket.resolvedAt)}</dd>
                </>
              )}
            </dl>
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h2 className="section-title">Actions</h2>

            {actions.includes('assign') && !isAdmin && (
              <Button disabled={actionPending} onClick={() => handleAssign(user._id)}>
                Assign to me
              </Button>
            )}

            {actions.includes('unassign') && !isAdmin && (
              <Button variant="secondary" disabled={actionPending} onClick={() => handleAssign(null)}>
                Unassign
              </Button>
            )}

            {isAdmin && ticket.status !== 'closed' && (
              <div className="form-field" style={{ marginBottom: 4 }}>
                <label className="form-label" htmlFor="admin-assignee">
                  Assign to
                </label>
                <select
                  id="admin-assignee"
                  className="form-select"
                  value={ticket.assignee?._id || ''}
                  disabled={actionPending}
                  onChange={(e) => handleAssign(e.target.value || null)}
                >
                  <option value="">Unassigned</option>
                  {agents.map((ag) => (
                    <option key={ag._id} value={ag._id}>
                      {ag.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {actions.includes('start_work') && (
              <Button disabled={actionPending} onClick={() => handleTransition('in_progress')}>
                Start work
              </Button>
            )}
            {actions.includes('put_on_hold') && (
              <Button
                variant="secondary"
                disabled={actionPending}
                onClick={() => setNoteModal({ open: true, targetStatus: 'on_hold', title: 'Put ticket on hold' })}
              >
                Put on hold
              </Button>
            )}
            {actions.includes('resolve') && (
              <Button disabled={actionPending} onClick={() => handleTransition('resolved')}>
                Mark resolved
              </Button>
            )}
            {actions.includes('close') && (
              <Button variant="secondary" disabled={actionPending} onClick={() => handleTransition('closed')}>
                Confirm &amp; close
              </Button>
            )}
            {actions.includes('reopen') && (
              <Button
                variant="secondary"
                disabled={actionPending}
                onClick={() => setNoteModal({ open: true, targetStatus: 'in_progress', title: 'Reopen ticket' })}
              >
                Reopen
              </Button>
            )}
            {actions.includes('delete') && (
              <Button variant="danger" disabled={actionPending} onClick={() => setDeleteModalOpen(true)}>
                Delete ticket
              </Button>
            )}
          </div>
        </aside>
      </div>

      <Modal
        isOpen={noteModal.open}
        onClose={() => setNoteModal({ open: false, targetStatus: '', title: '' })}
        title={noteModal.title}
      >
        <Textarea
          id="status-note"
          label="Reason (required)"
          value={statusNote}
          onChange={(e) => setStatusNote(e.target.value)}
        />
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <Button variant="secondary" onClick={() => setNoteModal({ open: false, targetStatus: '', title: '' })}>
            Cancel
          </Button>
          <Button
            isLoading={actionPending}
            disabled={!statusNote.trim()}
            onClick={() => handleTransition(noteModal.targetStatus, statusNote)}
          >
            Confirm
          </Button>
        </div>
      </Modal>

      <Modal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Delete ticket"
        disableOverlayClose
      >
        <p style={{ marginBottom: 12 }}>
          Type <strong className="mono">{ticket.code}</strong> to permanently delete this ticket, its comments, and activity logs.
        </p>
        <Input
          id="delete-confirm"
          label="Ticket code"
          value={deleteConfirmCode}
          onChange={(e) => setDeleteConfirmCode(e.target.value)}
        />
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <Button variant="secondary" onClick={() => setDeleteModalOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            isLoading={actionPending}
            disabled={deleteConfirmCode !== ticket.code}
            onClick={handleDeleteTicket}
          >
            Delete
          </Button>
        </div>
      </Modal>
    </div>
  );
}
