// Express router for /api/v1/categories endpoints.
// Mounted in routes/index.js.
const express = require('express');
const categoryController = require('../controllers/category.controller');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { ROLES } = require('../utils/constants');
const { idParamSchema } = require('../validators/common');
const { createCategorySchema, updateCategorySchema } = require('../validators/category.validators');

const router = express.Router();

router.use(protect);

router.get('/', categoryController.listCategories);
router.post(
  '/',
  authorize(ROLES.ADMIN),
  validate(createCategorySchema),
  categoryController.createCategory
);
router.patch(
  '/:id',
  authorize(ROLES.ADMIN),
  validate(idParamSchema, 'params'),
  validate(updateCategorySchema),
  categoryController.updateCategory
);

module.exports = router;
