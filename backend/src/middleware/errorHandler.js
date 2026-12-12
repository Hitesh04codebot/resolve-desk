// Central Express error handler mapping thrown errors to the standard JSON error envelope.
// Mounted last in app.js so all controller and middleware errors pass through here.
const env = require('../config/env');

function mapDuplicateKeyError(err) {
  const keyPattern = err.keyPattern || {};
  if (keyPattern.email) {
    return { status: 409, code: 'DUPLICATE_EMAIL', message: 'An account with this email already exists' };
  }
  if (keyPattern.name) {
    return { status: 409, code: 'DUPLICATE_CATEGORY', message: 'A category with this name already exists' };
  }
  return { status: 409, code: 'DUPLICATE_RESOURCE', message: 'Resource already exists' };
}

function mapError(err) {
  if (err.name === 'ApiError') {
    return { status: err.status, code: err.code, message: err.message, details: err.details || [] };
  }
  if (err.name === 'ZodError') {
    const details = err.errors.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message
    }));
    return { status: 400, code: 'VALIDATION_ERROR', message: 'Validation failed', details };
  }
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return { status: 400, code: 'VALIDATION_ERROR', message: 'Request body is not valid JSON', details: [] };
  }
  if (err.name === 'ValidationError' || err.name === 'CastError') {
    return { status: 400, code: 'VALIDATION_ERROR', message: 'Validation failed', details: [] };
  }
  if (err.code === 11000) {
    return { ...mapDuplicateKeyError(err), details: [] };
  }
  if (err.name === 'TokenExpiredError') {
    return { status: 401, code: 'TOKEN_EXPIRED', message: 'Session expired, please sign in again', details: [] };
  }
  if (err.name === 'JsonWebTokenError') {
    return { status: 401, code: 'TOKEN_INVALID', message: 'Invalid session', details: [] };
  }
  if (err.name === 'MongoNetworkError' || err.name === 'MongoServerSelectionError') {
    return { status: 503, code: 'SERVICE_UNAVAILABLE', message: 'Service temporarily unavailable', details: [] };
  }
  return { status: 500, code: 'INTERNAL_ERROR', message: 'Something went wrong', details: [] };
}

function errorHandler(err, req, res, _next) {
  const mapped = mapError(err);

  if (env.nodeEnv !== 'test') {
    console.error(`[${req.method} ${req.originalUrl}] ${mapped.status} ${mapped.code}`, err.stack || err.message);
  }

  return res.status(mapped.status).json({
    success: false,
    error: {
      code: mapped.code,
      message: mapped.message,
      details: mapped.details
    }
  });
}

module.exports = errorHandler;
