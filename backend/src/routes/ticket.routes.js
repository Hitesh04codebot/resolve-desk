// Express router for /api/v1/tickets endpoints, including nested comments and activity routes.
// Mounted in routes/index.js.
const express = require('express');
const ticketController = require('../controllers/ticket.controller');
const commentController = require('../controllers/comment.controller');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { ROLES } = require('../utils/constants');
const { idParamSchema } = require('../validators/common');
const {
  createTicketSchema,
  listTicketsQuerySchema,
  editTicketSchema,
  assignTicketSchema,
  transitionStatusSchema
} = require('../validators/ticket.validators');
const { createCommentSchema } = require('../validators/comment.validators');

const router = express.Router();

router.use(protect);

router.post('/', validate(createTicketSchema), ticketController.createTicket);
router.get('/', validate(listTicketsQuerySchema, 'query'), ticketController.listTickets);
router.get('/:id', validate(idParamSchema, 'params'), ticketController.getTicket);
router.patch(
  '/:id',
  validate(idParamSchema, 'params'),
  validate(editTicketSchema),
  ticketController.editTicket
);
router.post(
  '/:id/assign',
  authorize(ROLES.AGENT, ROLES.ADMIN),
  validate(idParamSchema, 'params'),
  validate(assignTicketSchema),
  ticketController.assignTicket
);
router.post(
  '/:id/status',
  validate(idParamSchema, 'params'),
  validate(transitionStatusSchema),
  ticketController.transitionStatus
);
router.delete(
  '/:id',
  authorize(ROLES.ADMIN),
  validate(idParamSchema, 'params'),
  ticketController.deleteTicket
);

router.get('/:id/activity', validate(idParamSchema, 'params'), ticketController.listActivity);
router.get('/:id/comments', validate(idParamSchema, 'params'), commentController.listComments);
router.post(
  '/:id/comments',
  validate(idParamSchema, 'params'),
  validate(createCommentSchema),
  commentController.addComment
);

module.exports = router;
