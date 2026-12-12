// Controller for admin user management and assignable staff listing.
// Enforces self-modification and last-admin guardrails.
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const escapeRegex = require('../utils/escapeRegex');
const { ROLES } = require('../utils/constants');
const { sendSuccess } = require('../utils/response');

const listUsers = asyncHandler(async (req, res) => {
  const { q, role, isActive, sort, page, limit } = req.query;
  const filter = {};

  if (q) {
    const regex = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: regex }, { email: regex }];
  }
  if (role) filter.role = role;
  if (isActive !== undefined) filter.isActive = isActive === 'true';

  const sortOption = sort === 'name' ? { name: 1, _id: 1 } : { createdAt: -1, _id: -1 };
  const skip = (page - 1) * limit;

  const [users, total] = await Promise.all([
    User.find(filter).sort(sortOption).skip(skip).limit(limit),
    User.countDocuments(filter)
  ]);

  return sendSuccess(res, 200, { users }, undefined, {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit) || 1
  });
});

const listAgents = asyncHandler(async (_req, res) => {
  const users = await User.find({
    role: { $in: [ROLES.AGENT, ROLES.ADMIN] },
    isActive: true
  })
    .select('_id name email')
    .sort({ name: 1 });

  return sendSuccess(res, 200, { users });
});

const getUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    throw new ApiError(404, 'NOT_FOUND', 'User not found');
  }
  return sendSuccess(res, 200, { user });
});

const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;
  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'DUPLICATE_EMAIL', 'An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);
  const user = await User.create({ name, email, passwordHash, role, isActive: true });
  return sendSuccess(res, 201, { user: user.toJSON() }, 'User created');
});

const updateUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, role, isActive } = req.body;

  const target = await User.findById(id);
  if (!target) {
    throw new ApiError(404, 'NOT_FOUND', 'User not found');
  }

  const isSelf = String(target._id) === String(req.user._id);
  if (isSelf && (role !== undefined || isActive !== undefined)) {
    throw new ApiError(403, 'SELF_MODIFICATION', 'You cannot change your own role or status');
  }

  const willDemoteOrDisableAdmin =
    target.role === ROLES.ADMIN &&
    target.isActive &&
    ((role !== undefined && role !== ROLES.ADMIN) || isActive === false);

  if (willDemoteOrDisableAdmin) {
    const activeAdmins = await User.countDocuments({ role: ROLES.ADMIN, isActive: true });
    if (activeAdmins <= 1) {
      throw new ApiError(409, 'LAST_ADMIN', 'At least one active admin is required');
    }
  }

  if (name !== undefined) target.name = name;
  if (role !== undefined) target.role = role;
  if (isActive !== undefined) target.isActive = isActive;

  await target.save();
  return sendSuccess(res, 200, { user: target.toJSON() }, 'User updated');
});

module.exports = {
  listUsers,
  listAgents,
  getUser,
  createUser,
  updateUser
};
