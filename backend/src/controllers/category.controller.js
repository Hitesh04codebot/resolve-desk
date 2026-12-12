// Thin controller for category CRUD endpoints.
// Handles listing, creation, and updates/deactivation.
const Category = require('../models/Category');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ROLES } = require('../utils/constants');
const { sendSuccess } = require('../utils/response');

const listCategories = asyncHandler(async (req, res) => {
  const includeInactive = req.user.role === ROLES.ADMIN && req.query.includeInactive === 'true';
  const filter = includeInactive ? {} : { isActive: true };
  const categories = await Category.find(filter).sort({ name: 1 });
  return sendSuccess(res, 200, { categories });
});

const createCategory = asyncHandler(async (req, res) => {
  const category = await Category.create(req.body);
  return sendSuccess(res, 201, { category }, 'Category created');
});

const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  });
  if (!category) {
    throw new ApiError(404, 'NOT_FOUND', 'Category not found');
  }
  return sendSuccess(res, 200, { category }, 'Category updated');
});

module.exports = {
  listCategories,
  createCategory,
  updateCategory
};
