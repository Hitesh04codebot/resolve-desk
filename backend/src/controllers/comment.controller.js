// Controller for listing, adding, and deleting ticket comments.
// Enforces internal note visibility and closed-ticket rules.
const Comment = require('../models/Comment');
const ticketService = require('../services/ticketService');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ROLES, TICKET_STATUSES } = require('../utils/constants');
const { sendSuccess } = require('../utils/response');

const listComments = asyncHandler(async (req, res) => {
  await ticketService.getTicketById(req.user, req.params.id);

  const filter = { ticket: req.params.id };
  // Why: internal notes are filtered in the database query for requesters so they are never fetched.
  if (req.user.role === ROLES.REQUESTER) {
    filter.isInternal = false;
  }

  const comments = await Comment.find(filter)
    .populate('author', 'name role')
    .sort({ createdAt: 1 });

  return sendSuccess(res, 200, { comments });
});

const addComment = asyncHandler(async (req, res) => {
  const ticket = await ticketService.getTicketById(req.user, req.params.id);

  if (ticket.status === TICKET_STATUSES.CLOSED) {
    throw new ApiError(422, 'TICKET_CLOSED', 'Cannot comment on a closed ticket');
  }

  if (req.user.role === ROLES.REQUESTER && req.body.isInternal) {
    throw new ApiError(403, 'FORBIDDEN', 'Requesters cannot add internal notes');
  }

  const comment = await Comment.create({
    ticket: req.params.id,
    author: req.user._id,
    body: req.body.body,
    isInternal: Boolean(req.body.isInternal)
  });

  await comment.populate('author', 'name role');
  return sendSuccess(res, 201, { comment }, 'Comment added');
});

const deleteComment = asyncHandler(async (req, res) => {
  const comment = await Comment.findById(req.params.commentId);
  if (!comment) {
    throw new ApiError(404, 'NOT_FOUND', 'Comment not found');
  }

  const isAuthor = String(comment.author) === String(req.user._id);
  if (!isAuthor && req.user.role !== ROLES.ADMIN) {
    throw new ApiError(403, 'FORBIDDEN', 'You can only delete your own comments');
  }

  await Comment.deleteOne({ _id: comment._id });
  return sendSuccess(res, 200, undefined, 'Comment deleted');
});

module.exports = {
  listComments,
  addComment,
  deleteComment
};
