// Catch-all middleware for unknown API routes, returning a JSON 404.
// Mounted after all /api/v1 routes and before errorHandler in app.js.
const ApiError = require('../utils/ApiError');

function notFound(req, _res, next) {
  next(new ApiError(404, 'NOT_FOUND', `Route ${req.method} ${req.originalUrl} not found`));
}

module.exports = notFound;
