// Shared Zod validation schemas reused across auth, user, category, and ticket validators.
// Enforces consistent rules for ObjectIds, names, emails, passwords, and pagination.
const { z } = require('zod');

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, 'Must be a valid 24-character hex id');

const idParamSchema = z.object({
  id: objectIdSchema
});

const nameSchema = z
  .string()
  .trim()
  .min(2, 'Name must be at least 2 characters')
  .max(60, 'Name must be at most 60 characters');

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Please provide a valid email address')
  .max(254, 'Email must be at most 254 characters');

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(64, 'Password must be at most 64 characters')
  .regex(/[A-Za-z]/, 'Password must contain at least one letter')
  .regex(/[0-9]/, 'Password must contain at least one digit');

const paginationQuerySchema = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10)
};

module.exports = {
  objectIdSchema,
  idParamSchema,
  nameSchema,
  emailSchema,
  passwordSchema,
  paginationQuerySchema
};
