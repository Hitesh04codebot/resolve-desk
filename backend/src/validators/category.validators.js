// Zod schemas for category endpoints.
// Used by category.routes.js.
const { z } = require('zod');

const categoryNameSchema = z
  .string()
  .trim()
  .min(2, 'Category name must be at least 2 characters')
  .max(40, 'Category name must be at most 40 characters');

const categoryDescriptionSchema = z
  .string()
  .trim()
  .max(200, 'Description must be at most 200 characters')
  .optional()
  .default('');

const createCategorySchema = z.object({
  name: categoryNameSchema,
  description: categoryDescriptionSchema
});

const updateCategorySchema = z
  .object({
    name: categoryNameSchema.optional(),
    description: z.string().trim().max(200, 'Description must be at most 200 characters').optional(),
    isActive: z.boolean().optional()
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided'
  });

module.exports = {
  createCategorySchema,
  updateCategorySchema
};
