// Zod validation middleware for request body, params, and query.
// Replaces req[source] with parsed data so unknown keys are stripped silently.
function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const parsed = schema.parse(req[source]);
    req[source] = parsed;
    next();
  };
}

module.exports = validate;
