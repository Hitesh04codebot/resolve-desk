// Custom error class carrying HTTP status, machine-readable error code, and field details.
// Thrown by middleware and services and formatted by errorHandler.
class ApiError extends Error {
  constructor(status, code, message, details = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

module.exports = ApiError;
