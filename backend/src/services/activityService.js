// Immutable activity timeline service.
// Only place in the codebase that writes ActivityLog documents.
const ActivityLog = require('../models/ActivityLog');

/**
 * Records an immutable activity entry for a ticket.
 * @param {{ ticketId: string, actorId: string, action: string, from?: string, to?: string, note?: string }} entry
 */
async function log({ ticketId, actorId, action, from = '', to = '', note = '' }) {
  return ActivityLog.create({
    ticket: ticketId,
    actor: actorId,
    action,
    from,
    to,
    note
  });
}

async function listForTicket(ticketId) {
  return ActivityLog.find({ ticket: ticketId })
    .populate('actor', 'name role')
    .sort({ createdAt: 1 });
}

module.exports = { log, listForTicket };
