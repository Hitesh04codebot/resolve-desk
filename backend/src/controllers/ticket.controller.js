// Thin HTTP controller for ticket CRUD, assignment, status transitions, and activity timeline.
// Delegates business logic to ticketService and activityService.
const ticketService = require('../services/ticketService');
const activityService = require('../services/activityService');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

const createTicket = asyncHandler(async (req, res) => {
  const ticket = await ticketService.createTicket(req.user, req.body);
  return sendSuccess(res, 201, { ticket }, 'Ticket created');
});

const listTickets = asyncHandler(async (req, res) => {
  const { tickets, meta } = await ticketService.listTickets(req.user, req.query);
  return sendSuccess(res, 200, { tickets }, undefined, meta);
});

const getTicket = asyncHandler(async (req, res) => {
  const ticket = await ticketService.getTicketById(req.user, req.params.id);
  return sendSuccess(res, 200, { ticket });
});

const editTicket = asyncHandler(async (req, res) => {
  const ticket = await ticketService.editTicket(req.user, req.params.id, req.body);
  return sendSuccess(res, 200, { ticket }, 'Ticket updated');
});

const assignTicket = asyncHandler(async (req, res) => {
  const ticket = await ticketService.assignTicket(req.user, req.params.id, req.body.assigneeId);
  return sendSuccess(res, 200, { ticket }, 'Ticket assignment updated');
});

const transitionStatus = asyncHandler(async (req, res) => {
  const { status, note } = req.body;
  const ticket = await ticketService.transitionStatus(req.user, req.params.id, status, note);
  return sendSuccess(res, 200, { ticket }, 'Ticket status updated');
});

const deleteTicket = asyncHandler(async (req, res) => {
  await ticketService.deleteTicket(req.params.id);
  return sendSuccess(res, 200, undefined, 'Ticket deleted');
});

const listActivity = asyncHandler(async (req, res) => {
  await ticketService.getTicketById(req.user, req.params.id);
  const activity = await activityService.listForTicket(req.params.id);
  return sendSuccess(res, 200, { activity });
});

module.exports = {
  createTicket,
  listTickets,
  getTicket,
  editTicket,
  assignTicket,
  transitionStatus,
  deleteTicket,
  listActivity
};
