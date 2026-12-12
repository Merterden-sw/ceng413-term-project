// Small input validator, written by hand so that every rule is easy to read.
//
// A schema describes the allowed fields:
//   { name: { type: 'string', required: true, maxLength: 200 },
//     priority: { type: 'enum', values: ['low', 'high'] } }
//
// validateBody(body, schema)                  -> for create (required fields checked)
// validateBody(body, schema, { partial: true }) -> for update (only sent fields checked)
//
// It returns a new object with only the known fields, or throws a 400 error
// listing every problem it found.
const { badRequest } = require('./errors');

const PRIORITIES = ['low', 'medium', 'high', 'critical'];

function checkField(name, value, rule) {
  if (value === null) {
    return rule.nullable ? null : `${name} cannot be null`;
  }
  switch (rule.type) {
    case 'string': {
      if (typeof value !== 'string') return `${name} must be a string`;
      const trimmed = value.trim();
      if (rule.required && trimmed.length === 0) return `${name} cannot be empty`;
      if (rule.maxLength && trimmed.length > rule.maxLength) {
        return `${name} must be at most ${rule.maxLength} characters`;
      }
      return null;
    }
    case 'int':
      if (!Number.isInteger(value)) return `${name} must be an integer`;
      if (rule.min !== undefined && value < rule.min) return `${name} must be >= ${rule.min}`;
      return null;
    case 'enum':
      if (!rule.values.includes(value)) {
        return `${name} must be one of: ${rule.values.join(', ')}`;
      }
      return null;
    default:
      throw new Error(`Unknown rule type: ${rule.type}`);
  }
}

function validateBody(body, schema, { partial = false } = {}) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw badRequest('Request body must be a JSON object');
  }

  const problems = [];
  const clean = {};

  for (const [name, rule] of Object.entries(schema)) {
    const present = Object.prototype.hasOwnProperty.call(body, name) && body[name] !== undefined;
    if (!present) {
      if (rule.required && !partial) problems.push(`${name} is required`);
      continue;
    }
    const problem = checkField(name, body[name], rule);
    if (problem) {
      problems.push(problem);
    } else {
      clean[name] = typeof body[name] === 'string' ? body[name].trim() : body[name];
    }
  }

  const unknown = Object.keys(body).filter((key) => !(key in schema));
  if (unknown.length > 0) problems.push(`Unknown field(s): ${unknown.join(', ')}`);

  if (problems.length > 0) throw badRequest('Validation failed', problems);
  if (partial && Object.keys(clean).length === 0) throw badRequest('Nothing to update');
  return clean;
}

// Turns ":id" from the URL into a positive integer, or throws a 400 error.
function parseId(raw, name = 'id') {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) throw badRequest(`${name} must be a positive integer`);
  return id;
}

// ?archived=false (default) -> only active rows
// ?archived=true            -> only archived rows
// ?archived=all             -> everything
function parseArchivedFilter(raw) {
  if (raw === undefined || raw === '' || raw === 'false') return 'active';
  if (raw === 'true') return 'archived';
  if (raw === 'all') return 'all';
  throw badRequest('archived must be true, false or all');
}

function parsePriorityFilter(raw) {
  if (raw === undefined || raw === '') return undefined;
  if (!PRIORITIES.includes(raw)) {
    throw badRequest(`priority must be one of: ${PRIORITIES.join(', ')}`);
  }
  return raw;
}

module.exports = {
  PRIORITIES,
  validateBody,
  parseId,
  parseArchivedFilter,
  parsePriorityFilter,
};
