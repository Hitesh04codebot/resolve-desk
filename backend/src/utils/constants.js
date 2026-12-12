// Shared domain constants for roles, ticket statuses, priorities, and activity actions.
// Imported by models, validators, services, and config modules.

const ROLES = Object.freeze({
  REQUESTER: 'requester',
  AGENT: 'agent',
  ADMIN: 'admin'
});

const TICKET_STATUSES = Object.freeze({
  OPEN: 'open',
  IN_PROGRESS: 'in_progress',
  ON_HOLD: 'on_hold',
  RESOLVED: 'resolved',
  CLOSED: 'closed'
});

const ACTIVE_STATUSES = Object.freeze([
  TICKET_STATUSES.OPEN,
  TICKET_STATUSES.IN_PROGRESS,
  TICKET_STATUSES.ON_HOLD
]);

const PRIORITIES = Object.freeze({
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  URGENT: 'urgent'
});

const ACTIVITY_ACTIONS = Object.freeze({
  CREATED: 'created',
  STATUS_CHANGED: 'status_changed',
  ASSIGNED: 'assigned',
  UNASSIGNED: 'unassigned',
  PRIORITY_CHANGED: 'priority_changed',
  EDITED: 'edited'
});

module.exports = {
  ROLES,
  TICKET_STATUSES,
  ACTIVE_STATUSES,
  PRIORITIES,
  ACTIVITY_ACTIONS
};
