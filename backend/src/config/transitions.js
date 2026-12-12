// Single source of truth for the ticket status state machine and role permissions.
// Used by ticketService for status transitions and allowedActions computation.
const { ROLES, TICKET_STATUSES } = require('../utils/constants');

const { OPEN, IN_PROGRESS, ON_HOLD, RESOLVED, CLOSED } = TICKET_STATUSES;
const { REQUESTER, AGENT, ADMIN } = ROLES;

// Each entry defines a valid (from -> to) transition, who may perform it, and extra rules.
// Why: enforcing transitions in one table prevents UI and API rules from drifting apart.
const TRANSITIONS = [
  {
    from: OPEN,
    to: IN_PROGRESS,
    roles: [AGENT, ADMIN],
    requireAssignee: true,
    requireAssignedActorForAgent: true,
    requireNote: false
  },
  {
    from: OPEN,
    to: CLOSED,
    roles: [REQUESTER, ADMIN],
    requireRequesterOwner: true,
    requireNote: false
  },
  {
    from: IN_PROGRESS,
    to: ON_HOLD,
    roles: [AGENT, ADMIN],
    requireAssignedActorForAgent: true,
    requireNote: true
  },
  {
    from: IN_PROGRESS,
    to: RESOLVED,
    roles: [AGENT, ADMIN],
    requireAssignedActorForAgent: true,
    requireNote: false,
    setResolvedAt: true
  },
  {
    from: ON_HOLD,
    to: IN_PROGRESS,
    roles: [AGENT, ADMIN],
    requireAssignedActorForAgent: true,
    requireNote: false
  },
  {
    from: RESOLVED,
    to: CLOSED,
    roles: [REQUESTER, ADMIN],
    requireRequesterOwner: true,
    requireNote: false,
    setClosedAt: true
  },
  {
    from: RESOLVED,
    to: IN_PROGRESS,
    roles: [REQUESTER, ADMIN],
    requireRequesterOwner: true,
    requireNote: true,
    clearResolvedAt: true
  }
];

function findTransition(fromStatus, toStatus) {
  return TRANSITIONS.find((rule) => rule.from === fromStatus && rule.to === toStatus) || null;
}

function canActorPerformTransition(rule, ticket, actor) {
  if (!rule || !actor || !rule.roles.includes(actor.role)) {
    return false;
  }
  if (actor.role === ADMIN) {
    return true;
  }
  const actorId = String(actor._id);
  if (actor.role === AGENT && rule.requireAssignedActorForAgent) {
    return Boolean(ticket.assignee) && String(ticket.assignee._id || ticket.assignee) === actorId;
  }
  if (actor.role === REQUESTER && rule.requireRequesterOwner) {
    return String(ticket.requester._id || ticket.requester) === actorId;
  }
  return true;
}

module.exports = {
  TRANSITIONS,
  findTransition,
  canActorPerformTransition
};
