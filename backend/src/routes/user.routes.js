// Express router for /api/v1/users endpoints.
// /agents is declared before /:id so 'agents' is not treated as an ObjectId.
const express = require('express');
const userController = require('../controllers/user.controller');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { ROLES } = require('../utils/constants');
const { idParamSchema } = require('../validators/common');
const {
  listUsersQuerySchema,
  createUserSchema,
  updateUserSchema
} = require('../validators/user.validators');

const router = express.Router();

router.use(protect);

router.get('/agents', authorize(ROLES.AGENT, ROLES.ADMIN), userController.listAgents);

router.get(
  '/',
  authorize(ROLES.ADMIN),
  validate(listUsersQuerySchema, 'query'),
  userController.listUsers
);
router.get(
  '/:id',
  authorize(ROLES.ADMIN),
  validate(idParamSchema, 'params'),
  userController.getUser
);
router.post(
  '/',
  authorize(ROLES.ADMIN),
  validate(createUserSchema),
  userController.createUser
);
router.patch(
  '/:id',
  authorize(ROLES.ADMIN),
  validate(idParamSchema, 'params'),
  validate(updateUserSchema),
  userController.updateUser
);

module.exports = router;
