// Core ticket business logic: scoping, atomic numbering, SLA, assignment, state machine, and cascade delete.
// Called by ticket.controller.js and comment.controller.js.
const Ticket = require('../models/Ticket');
const Category = require('../models/Category');
const Counter = require('../models/Counter');
const User = require('../models/User');
const Comment = require('../models/Comment');
const ActivityLog = require('../models/ActivityLog');
const activityService = require('./activityService');
const { calculateDueAt, isOverdue } = require('../config/sla');
const { findTransition, canActorPerformTransition } = require('../config/transitions');
const ApiError = require('../utils/ApiError');
const escapeRegex = require('../utils/escapeRegex');
const {
  ROLES,
  TICKET_STATUSES,
  ACTIVE_STATUSES,
  PRIORITIES,
  ACTIVITY_ACTIONS
} = require('../utils/constants');
const { statusEnum, priorityEnum } = require('../validators/ticket.validators');

// Why: requesters must never see other users' tickets. Merging this scope into every
// query guarantees row-level isolation in MongoDB regardless of client parameters.
function buildScope(user) {
  if (user.role === ROLES.REQUESTER) {
    return { requester: user._id };
  }
  return {};
}

async function getNextTicketNumber() {
  const counter = await Counter.findOneAndUpdate(
    { _id: 'ticket' },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return counter.seq;
}

async function assertActiveCategory(categoryId) {
  const category = await Category.findOne({ _id: categoryId, isActive: true });
  if (!category) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid or inactive category', [
      { field: 'category', message: 'Category must exist and be active' }
    ]);
  }
  return category;
}

function computeAllowedActions(ticket, user) {
  const actions = [];
  const isClosed = ticket.status === TICKET_STATUSES.CLOSED;
  const isRequester = user.role === ROLES.REQUESTER;
  const isAdmin = user.role === ROLES.ADMIN;
  const isAgent = user.role === ROLES.AGENT;
  const isOwner = String(ticket.requester._id || ticket.requester) === String(user._id);
  const isAssignee =
    Boolean(ticket.assignee) &&
    String(ticket.assignee._id || ticket.assignee) === String(user._id);

  if (!isClosed && (!isRequester || isOwner)) {
    actions.push('comment');
  }
  if (isAdmin || (isRequester && isOwner && ticket.status === TICKET_STATUSES.OPEN) || (isAgent && !isClosed)) {
    actions.push('edit');
  }
  if (!isClosed && (isAdmin || (isAgent && !ticket.assignee))) {
    actions.push('assign');
  }
  if (!isClosed && ticket.assignee && (isAdmin || (isAgent && isAssignee))) {
    actions.push('unassign');
  }

  const transitionMap = [
    { to: TICKET_STATUSES.IN_PROGRESS, action: ticket.status === TICKET_STATUSES.RESOLVED ? 'reopen' : 'start_work' },
    { to: TICKET_STATUSES.ON_HOLD, action: 'put_on_hold' },
    { to: TICKET_STATUSES.RESOLVED, action: 'resolve' },
    { to: TICKET_STATUSES.CLOSED, action: 'close' }
  ];

  for (const item of transitionMap) {
    const rule = findTransition(ticket.status, item.to);
    if (!rule) continue;
    if (rule.requireAssignee && !ticket.assignee) continue;
    if (canActorPerformTransition(rule, ticket, user)) {
      actions.push(item.action);
    }
  }

  if (isAdmin) {
    actions.push('delete');
  }
  return actions;
}

/**
 * Creates a new ticket with an atomic sequential number and SLA due date.
 * @param {object} user
 * @param {{ title: string, description: string, category: string, priority: string }} input
 */
async function createTicket(user, input) {
  await assertActiveCategory(input.category);
  const ticketNumber = await getNextTicketNumber();
  const now = new Date();
  const dueAt = calculateDueAt(input.priority, now);

  const ticket = await Ticket.create({
    ticketNumber,
    title: input.title,
    description: input.description,
    category: input.category,
    priority: input.priority,
    status: TICKET_STATUSES.OPEN,
    requester: user._id,
    assignee: null,
    dueAt
  });

  await activityService.log({
    ticketId: ticket._id,
    actorId: user._id,
    action: ACTIVITY_ACTIONS.CREATED
  });

  return ticket.populate([
    { path: 'category', select: 'name' },
    { path: 'requester', select: 'name email' },
    { path: 'assignee', select: 'name email' }
  ]);
}

function parseCommaEnum(value, enumSchema, fieldName) {
  if (!value) return null;
  const items = value.split(',').map((item) => item.trim()).filter(Boolean);
  for (const item of items) {
    const result = enumSchema.safeParse(item);
    if (!result.success) {
      throw new ApiError(400, 'VALIDATION_ERROR', `Invalid ${fieldName} filter`, [
        { field: fieldName, message: `Invalid ${fieldName} value: ${item}` }
      ]);
    }
  }
  return items;
}

function buildListFilter(user, query) {
  const filter = { ...buildScope(user) };

  if (query.q) {
    const codeMatch = query.q.match(/^(?:RD-)?(\d+)$/i);
    if (codeMatch) {
      filter.ticketNumber = Number(codeMatch[1]);
    } else {
      filter.title = new RegExp(escapeRegex(query.q), 'i');
    }
  }

  const statuses = parseCommaEnum(query.status, statusEnum, 'status');
  if (statuses) filter.status = { $in: statuses };

  const priorities = parseCommaEnum(query.priority, priorityEnum, 'priority');
  if (priorities) filter.priority = { $in: priorities };

  if (query.category) filter.category = query.category;

  if (user.role !== ROLES.REQUESTER) {
    if (query.assignee === 'me') filter.assignee = user._id;
    else if (query.assignee === 'unassigned') filter.assignee = null;
    else if (query.assignee) filter.assignee = query.assignee;

    if (query.requester === 'me') filter.requester = user._id;
    else if (query.requester) filter.requester = query.requester;
  }

  if (query.overdue === 'true') {
    filter.dueAt = { $lt: new Date() };
    filter.status = filter.status
      ? { $in: statuses.filter((s) => ACTIVE_STATUSES.includes(s)) }
      : { $in: ACTIVE_STATUSES };
  }

  return filter;
}

function buildSortOption(sort) {
  if (sort === '-priority') {
    return { priority: -1, _id: -1 };
  }
  const direction = sort.startsWith('-') ? -1 : 1;
  const field = sort.replace(/^-/, '');
  return { [field]: direction, _id: direction };
}

/**
 * Lists tickets with role-enforced scoping, search, filters, sorting, and pagination.
 */
async function listTickets(user, query) {
  const filter = buildListFilter(user, query);
  const sortOption = buildSortOption(query.sort);
  const skip = (query.page - 1) * query.limit;

  const [rows, total] = await Promise.all([
    Ticket.find(filter)
      .select('-description')
      .populate('category', 'name')
      .populate('requester', 'name')
      .populate('assignee', 'name')
      .sort(sortOption)
      .skip(skip)
      .limit(query.limit)
      .lean(),
    Ticket.countDocuments(filter)
  ]);

  const now = new Date();
  const tickets = rows.map((row) => ({
    ...row,
    code: `RD-${String(row.ticketNumber).padStart(4, '0')}`,
    isOverdue: isOverdue(row, now)
  }));

  return {
    tickets,
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit) || 1
    }
  };
}

/**
 * Loads a single ticket within the caller's scope and computes allowedActions.
 */
async function getTicketById(user, ticketId) {
  const ticket = await Ticket.findOne({ _id: ticketId, ...buildScope(user) })
    .populate('category', 'name')
    .populate('requester', 'name email')
    .populate('assignee', 'name email');

  if (!ticket) {
    throw new ApiError(404, 'NOT_FOUND', 'Ticket not found');
  }

  const ticketObj = ticket.toJSON();
  ticketObj.allowedActions = computeAllowedActions(ticket, user);
  return ticketObj;
}

/**
 * Edits ticket fields per role rules and recalculates SLA dueAt on priority change.
 */
async function editTicket(user, ticketId, input) {
  const ticket = await Ticket.findOne({ _id: ticketId, ...buildScope(user) });
  if (!ticket) {
    throw new ApiError(404, 'NOT_FOUND', 'Ticket not found');
  }

  if (user.role === ROLES.REQUESTER && ticket.status !== TICKET_STATUSES.OPEN) {
    throw new ApiError(422, 'TICKET_NOT_EDITABLE', 'Only open tickets can be edited');
  }

  if (user.role === ROLES.AGENT && (input.title !== undefined || input.description !== undefined)) {
    throw new ApiError(403, 'FORBIDDEN', 'Agents can only edit priority and category');
  }

  if (input.category) {
    await assertActiveCategory(input.category);
    ticket.category = input.category;
  }
  if (input.title !== undefined) ticket.title = input.title;
  if (input.description !== undefined) ticket.description = input.description;

  const oldPriority = ticket.priority;
  if (input.priority && input.priority !== oldPriority) {
    ticket.priority = input.priority;
    ticket.dueAt = calculateDueAt(input.priority, new Date());
    await activityService.log({
      ticketId: ticket._id,
      actorId: user._id,
      action: ACTIVITY_ACTIONS.PRIORITY_CHANGED,
      from: oldPriority,
      to: input.priority
    });
  } else {
    await activityService.log({
      ticketId: ticket._id,
      actorId: user._id,
      action: ACTIVITY_ACTIONS.EDITED
    });
  }

  await ticket.save();
  return getTicketById(user, ticket._id);
}

/**
 * Assigns, claims, or unassigns a ticket with optimistic concurrency and status invariant.
 */
async function assignTicket(user, ticketId, assigneeId) {
  const ticket = await Ticket.findById(ticketId).populate('assignee', 'name');
  if (!ticket) {
    throw new ApiError(404, 'NOT_FOUND', 'Ticket not found');
  }
  if (ticket.status === TICKET_STATUSES.CLOSED) {
    throw new ApiError(422, 'TICKET_CLOSED', 'Closed tickets cannot be reassigned');
  }

  if (user.role === ROLES.AGENT) {
    const isClaimingSelf = assigneeId && String(assigneeId) === String(user._id) && !ticket.assignee;
    const isUnassigningSelf =
      assigneeId === null && ticket.assignee && String(ticket.assignee._id) === String(user._id);
    if (!isClaimingSelf && !isUnassigningSelf) {
      throw new ApiError(403, 'FORBIDDEN', 'Agents can only claim unassigned tickets or unassign themselves');
    }
  }

  let nextAssignee = null;
  if (assigneeId) {
    nextAssignee = await User.findOne({
      _id: assigneeId,
      role: { $in: [ROLES.AGENT, ROLES.ADMIN] },
      isActive: true
    });
    if (!nextAssignee) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Assignee must be an active agent or admin', [
        { field: 'assigneeId', message: 'Assignee must be an active agent or admin' }
      ]);
    }
  }

  const updateFields = { assignee: nextAssignee ? nextAssignee._id : null };
  // Invariant: in_progress and on_hold tickets must have an assignee.
  const shouldReopen =
    !nextAssignee &&
    (ticket.status === TICKET_STATUSES.IN_PROGRESS || ticket.status === TICKET_STATUSES.ON_HOLD);
  if (shouldReopen) {
    updateFields.status = TICKET_STATUSES.OPEN;
  }

  // Why: conditional filter prevents two agents from claiming the same ticket simultaneously.
  const updated = await Ticket.findOneAndUpdate(
    { _id: ticket._id, assignee: ticket.assignee ? ticket.assignee._id : null },
    updateFields,
    { new: true }
  );

  if (!updated) {
    throw new ApiError(409, 'STALE_STATE', 'This ticket was just updated, please review and retry');
  }

  const oldName = ticket.assignee ? ticket.assignee.name : '';
  await activityService.log({
    ticketId: ticket._id,
    actorId: user._id,
    action: nextAssignee ? ACTIVITY_ACTIONS.ASSIGNED : ACTIVITY_ACTIONS.UNASSIGNED,
    from: oldName,
    to: nextAssignee ? nextAssignee.name : ''
  });

  if (shouldReopen) {
    await activityService.log({
      ticketId: ticket._id,
      actorId: user._id,
      action: ACTIVITY_ACTIONS.STATUS_CHANGED,
      from: ticket.status,
      to: TICKET_STATUSES.OPEN
    });
  }

  return getTicketById(user, ticket._id);
}

/**
 * Transitions ticket status through the state machine with optimistic concurrency.
 */
async function transitionStatus(user, ticketId, targetStatus, note = '') {
  const ticket = await Ticket.findOne({ _id: ticketId, ...buildScope(user) });
  if (!ticket) {
    throw new ApiError(404, 'NOT_FOUND', 'Ticket not found');
  }

  const rule = findTransition(ticket.status, targetStatus);
  if (!rule) {
    throw new ApiError(422, 'INVALID_TRANSITION', 'That status change is not allowed');
  }

  if (!canActorPerformTransition(rule, ticket, user)) {
    throw new ApiError(403, 'FORBIDDEN', 'You do not have permission to perform this status change');
  }

  if (rule.requireAssignee && !ticket.assignee) {
    throw new ApiError(422, 'ASSIGNEE_REQUIRED', 'Ticket must have an assignee before starting work');
  }

  if (rule.requireNote && !note.trim()) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'A note is required for this status change', [
      { field: 'note', message: 'Note is required' }
    ]);
  }

  const updateFields = { status: targetStatus };
  if (rule.setResolvedAt) updateFields.resolvedAt = new Date();
  if (rule.clearResolvedAt) updateFields.resolvedAt = null;
  if (rule.setClosedAt) updateFields.closedAt = new Date();

  // Why: conditional filter ensures concurrent status updates fail cleanly with STALE_STATE.
  const updated = await Ticket.findOneAndUpdate(
    { _id: ticket._id, status: ticket.status },
    updateFields,
    { new: true }
  );

  if (!updated) {
    throw new ApiError(409, 'STALE_STATE', 'This ticket was just updated, please review and retry');
  }

  await activityService.log({
    ticketId: ticket._id,
    actorId: user._id,
    action: ACTIVITY_ACTIONS.STATUS_CHANGED,
    from: ticket.status,
    to: targetStatus,
    note
  });

  return getTicketById(user, ticket._id);
}

/**
 * Deletes a ticket and cascades to its comments and activity logs (admin only).
 */
async function deleteTicket(ticketId) {
  const ticket = await Ticket.findById(ticketId);
  if (!ticket) {
    throw new ApiError(404, 'NOT_FOUND', 'Ticket not found');
  }
  await Promise.all([
    Comment.deleteMany({ ticket: ticket._id }),
    ActivityLog.deleteMany({ ticket: ticket._id })
  ]);
  await Ticket.deleteOne({ _id: ticket._id });
}

module.exports = {
  buildScope,
  createTicket,
  listTickets,
  getTicketById,
  editTicket,
  assignTicket,
  transitionStatus,
  deleteTicket
};
