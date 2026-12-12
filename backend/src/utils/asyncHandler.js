// Wraps async Express route handlers to forward rejected promises to errorHandler.
// Used by all controllers because Express 4 does not catch async rejections automatically.
function asyncHandler(handler) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;
