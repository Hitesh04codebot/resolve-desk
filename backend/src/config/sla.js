// Defines SLA target resolution hours and pure helper functions for due dates and overdue checks.
// Used by Ticket model virtuals, ticketService, and SLA unit tests.
const { ACTIVE_STATUSES, PRIORITIES } = require('../utils/constants');

// Calendar hours per priority. Business-hours calendars are intentionally out of scope.
const SLA_HOURS = Object.freeze({
  [PRIORITIES.URGENT]: 8,
  [PRIORITIES.HIGH]: 24,
  [PRIORITIES.MEDIUM]: 48,
  [PRIORITIES.LOW]: 72
});

const MS_PER_HOUR = 60 * 60 * 1000;

/**
 * Computes the SLA due date from a starting timestamp.
 * @param {string} priority - Ticket priority (low|medium|high|urgent)
 * @param {Date} [from=new Date()] - Reference timestamp
 * @returns {Date}
 */
function calculateDueAt(priority, from = new Date()) {
  const hours = SLA_HOURS[priority];
  if (!hours) {
    throw new Error(`Unknown priority for SLA calculation: ${priority}`);
  }
  return new Date(from.getTime() + hours * MS_PER_HOUR);
}

/**
 * Determines whether a ticket is currently overdue.
 * Resolved and closed tickets are never overdue regardless of dueAt.
 * @param {{ status: string, dueAt: Date|string }} ticket
 * @param {Date} [now=new Date()]
 * @returns {boolean}
 */
function isOverdue(ticket, now = new Date()) {
  if (!ticket || !ticket.dueAt) {
    return false;
  }
  if (!ACTIVE_STATUSES.includes(ticket.status)) {
    return false;
  }
  return now.getTime() > new Date(ticket.dueAt).getTime();
}

module.exports = {
  SLA_HOURS,
  calculateDueAt,
  isOverdue
};
