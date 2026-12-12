// Zod schemas for authentication and profile endpoints.
// Used by auth.routes.js via validate middleware.
const { z } = require('zod');
const { nameSchema, emailSchema, passwordSchema } = require('./common');

const registerSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema
});

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required')
});

const updateProfileSchema = z.object({
  name: nameSchema
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: passwordSchema
});

module.exports = {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  changePasswordSchema
};
