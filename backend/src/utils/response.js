// Formats successful API responses using the standard { success, message, data, meta } envelope.
// Used by all controllers to keep response shapes consistent.
function sendSuccess(res, status, data, message, meta) {
  const payload = { success: true };
  if (message) {
    payload.message = message;
  }
  if (data !== undefined) {
    payload.data = data;
  }
  if (meta) {
    payload.meta = meta;
  }
  return res.status(status).json(payload);
}

module.exports = { sendSuccess };
