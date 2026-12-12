// Authentication business logic: registration, login, profile update, and password change.
// Called by auth.controller.js.
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const { ROLES } = require('../utils/constants');
const { signToken } = require('../utils/token');

/**
 * Registers a new requester account and returns the user and JWT.
 * @param {{ name: string, email: string, password: string }} input
 * @returns {Promise<{ user: object, token: string }>}
 * @throws {ApiError} 409 DUPLICATE_EMAIL
 */
async function register({ name, email, password }) {
  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'DUPLICATE_EMAIL', 'An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);
  // Role is always requester on self-registration regardless of any client input.
  const user = await User.create({
    name,
    email,
    passwordHash,
    role: ROLES.REQUESTER,
    isActive: true
  });

  const token = signToken(user._id);
  return { user: user.toJSON(), token };
}

/**
 * Authenticates a user by email and password and returns the user and JWT.
 * @param {{ email: string, password: string }} input
 * @returns {Promise<{ user: object, token: string }>}
 * @throws {ApiError} 401 INVALID_CREDENTIALS | 403 ACCOUNT_DISABLED
 */
async function login({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'ACCOUNT_DISABLED', 'This account has been disabled');
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = signToken(user._id);
  return { user: user.toJSON(), token };
}

/**
 * Updates the current user's display name.
 * @param {string} userId
 * @param {string} name
 * @returns {Promise<object>}
 */
async function updateProfile(userId, name) {
  const user = await User.findByIdAndUpdate(
    userId,
    { name },
    { new: true, runValidators: true }
  );
  return user.toJSON();
}

/**
 * Changes the current user's password after verifying currentPassword.
 * @param {string} userId
 * @param {string} currentPassword
 * @param {string} newPassword
 * @returns {Promise<void>}
 * @throws {ApiError} 400 VALIDATION_ERROR
 */
async function changePassword(userId, currentPassword, newPassword) {
  const user = await User.findById(userId).select('+passwordHash');
  const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isMatch) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Current password is incorrect', [
      { field: 'currentPassword', message: 'Current password is incorrect' }
    ]);
  }

  if (currentPassword === newPassword) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'New password must differ from current password', [
      { field: 'newPassword', message: 'New password must differ from current password' }
    ]);
  }

  user.passwordHash = await bcrypt.hash(newPassword, env.bcryptRounds);
  await user.save();
}

module.exports = {
  register,
  login,
  updateProfile,
  changePassword
};
