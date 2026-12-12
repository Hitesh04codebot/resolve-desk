// Escapes special regex characters in user-supplied search strings.
// Prevents ReDoS and unintended regex matching in MongoDB $regex queries.
function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = escapeRegex;
