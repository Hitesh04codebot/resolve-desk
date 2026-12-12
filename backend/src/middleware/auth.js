// Authentication and role-based authorization middleware.
// protect verifies JWT and loads the active user from MongoDB; authorize checks roles.
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { verifyToken } = require('../utils/token');

const protect = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'TOKEN_MISSING', 'Authentication required');
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new ApiError(401, 'TOKEN_MISSING', 'Authentication required');
  }

  const payload = verifyToken(token);
  // Why: role and isActive are read from MongoDB on every request so demotions or
  // deactivations take effect immediately instead of waiting up to 12h for token expiry.
  const user = await User.findById(payload.sub);
  if (!user || !user.isActive) {
    throw new ApiError(401, 'UNAUTHENTICATED', 'Authentication required');
  }

  req.user = user;
  next();
});

function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return next(new ApiError(403, 'FORBIDDEN', 'You do not have permission to do this'));
    }
    return next();
  };
}

module.exports = { protect, authorize };
