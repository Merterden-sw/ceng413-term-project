// An error that carries an HTTP status code.
// Throw it from a route and the error handler turns it into a JSON response.
class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

const notFound = (what) => new HttpError(404, `${what} not found`);
const badRequest = (message, details) => new HttpError(400, message, details);
const conflict = (message) => new HttpError(409, message);

module.exports = { HttpError, notFound, badRequest, conflict };
