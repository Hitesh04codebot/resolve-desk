// Thin HTTP controller for authentication and profile endpoints.
// Delegates business logic to authService and formats responses.
const authService = require('../services/authService');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

const register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body);
  return sendSuccess(res, 201, result, 'Account created');
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  return sendSuccess(res, 200, result, 'Signed in');
});

const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, 200, { user: req.user.toJSON() });
});

const logout = asyncHandler(async (_req, res) => {
  return sendSuccess(res, 200, undefined, 'Signed out');
});

const updateMe = asyncHandler(async (req, res) => {
  const user = await authService.updateProfile(req.user._id, req.body.name);
  return sendSuccess(res, 200, { user }, 'Profile updated');
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  await authService.changePassword(req.user._id, currentPassword, newPassword);
  return sendSuccess(res, 200, undefined, 'Password updated');
});

module.exports = {
  register,
  login,
  getMe,
  logout,
  updateMe,
  changePassword
};
