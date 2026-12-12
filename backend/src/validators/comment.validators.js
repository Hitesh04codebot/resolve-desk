// Zod schemas for adding comments to a ticket.
// Used by ticket.routes.js.
const { z } = require('zod');

const createCommentSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, 'Comment cannot be empty')
    .max(2000, 'Comment must be at most 2000 characters'),
  isInternal: z.boolean().optional().default(false)
});

module.exports = { createCommentSchema };
