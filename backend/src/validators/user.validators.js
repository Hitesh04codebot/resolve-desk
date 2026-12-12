// Zod schemas for admin user management and assignable staff endpoints.
// Used by user.routes.js.
const { z } = require('zod');
const { ROLES } = require('../utils/constants');
const {
  nameSchema,
  emailSchema,
  passwordSchema,
  paginationQuerySchema
} = require('./common');

const roleEnum = z.enum([ROLES.REQUESTER, ROLES.AGENT, ROLES.ADMIN]);

const listUsersQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  role: roleEnum.optional(),
  isActive: z.enum(['true', 'false']).optional(),
  sort: z.enum(['name', '-createdAt']).default('-createdAt'),
  ...paginationQuerySchema
});

const createUserSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
  role: roleEnum
});

const updateUserSchema = z
  .object({
    name: nameSchema.optional(),
    role: roleEnum.optional(),
    isActive: z.boolean().optional()
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided'
  });

module.exports = {
  listUsersQuerySchema,
  createUserSchema,
  updateUserSchema
};
