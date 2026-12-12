// Express router for /api/v1/comments/:commentId endpoint.
// Mounted in routes/index.js.
const express = require('express');
const { z } = require('zod');
const commentController = require('../controllers/comment.controller');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { objectIdSchema } = require('../validators/common');

const router = express.Router();

const commentIdParamSchema = z.object({
  commentId: objectIdSchema
});

router.delete(
  '/:commentId',
  protect,
  validate(commentIdParamSchema, 'params'),
  commentController.deleteComment
);

module.exports = router;
