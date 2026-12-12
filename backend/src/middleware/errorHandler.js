// Turns every error into the same JSON shape:
//   { "error": { "message": "...", "details": [...] } }
const { HttpError } = require('../utils/errors');

// PostgreSQL error codes we can explain to the client.
// https://www.postgresql.org/docs/current/errcodes-appendix.html
const PG_ERRORS = {
  23503: [400, 'Referenced record does not exist'], // foreign_key_violation
  23505: [409, 'Record already exists'], // unique_violation
  23514: [400, 'Value breaks a database rule'], // check_violation
  '22P02': [400, 'Invalid value format'], // invalid_text_representation
};

function notFoundRoute(req, res) {
  res.status(404).json({ error: { message: `Route not found: ${req.method} ${req.path}` } });
}

// Express recognises an error handler by its 4 parameters, so `next` must stay.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: { message: err.message, details: err.details } });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { message: 'Request body is not valid JSON' } });
  }
  if (err.code && PG_ERRORS[err.code]) {
    const [status, message] = PG_ERRORS[err.code];
    return res.status(status).json({ error: { message } });
  }
  console.error(err);
  return res.status(500).json({ error: { message: 'Internal server error' } });
}

module.exports = { errorHandler, notFoundRoute };
