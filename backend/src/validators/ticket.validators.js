// Zod schemas for ticket creation, listing/filtering, editing, assignment, and status transitions.
// Used by ticket.routes.js.
const { z } = require('zod');
const { PRIORITIES, TICKET_STATUSES } = require('../utils/constants');
const { objectIdSchema, paginationQuerySchema } = require('./common');

const priorityEnum = z.enum([
  PRIORITIES.LOW,
  PRIORITIES.MEDIUM,
  PRIORITIES.HIGH,
  PRIORITIES.URGENT
]);

const statusEnum = z.enum([
  TICKET_STATUSES.OPEN,
  TICKET_STATUSES.IN_PROGRESS,
  TICKET_STATUSES.ON_HOLD,
  TICKET_STATUSES.RESOLVED,
  TICKET_STATUSES.CLOSED
]);

const sortEnum = z.enum([
  'createdAt',
  '-createdAt',
  'updatedAt',
  '-updatedAt',
  'dueAt',
  '-priority'
]);

const createTicketSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, 'Title must be at least 5 characters')
    .max(120, 'Title must be at most 120 characters'),
  description: z
    .string()
    .trim()
    .min(10, 'Description must be at least 10 characters')
    .max(5000, 'Description must be at most 5000 characters'),
  category: objectIdSchema,
  priority: priorityEnum.default(PRIORITIES.MEDIUM)
});

const listTicketsQuerySchema = z.object({
  ...paginationQuerySchema,
  q: z.string().trim().max(120).optional(),
  status: z.string().trim().optional(),
  priority: z.string().trim().optional(),
  category: objectIdSchema.optional(),
  assignee: z.string().trim().optional(),
  requester: z.string().trim().optional(),
  overdue: z.enum(['true', 'false']).optional(),
  sort: sortEnum.default('-createdAt')
});

const editTicketSchema = z
  .object({
    title: z.string().trim().min(5).max(120).optional(),
    description: z.string().trim().min(10).max(5000).optional(),
    category: objectIdSchema.optional(),
    priority: priorityEnum.optional()
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided'
  });

const assignTicketSchema = z.object({
  assigneeId: objectIdSchema.nullable()
});

const transitionStatusSchema = z.object({
  status: statusEnum,
  note: z.string().trim().max(500, 'Note must be at most 500 characters').optional().default('')
});

module.exports = {
  createTicketSchema,
  listTicketsQuerySchema,
  editTicketSchema,
  assignTicketSchema,
  transitionStatusSchema,
  statusEnum,
  priorityEnum
};
