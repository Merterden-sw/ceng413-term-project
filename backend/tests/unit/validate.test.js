const {
  validateBody, parseId, parseArchivedFilter, parsePriorityFilter,
} = require('../../src/utils/validate');
const { toCamel } = require('../../src/utils/case');

const schema = {
  name: { type: 'string', required: true, maxLength: 5 },
  priority: { type: 'enum', values: ['low', 'high'] },
  count: { type: 'int', min: 0 },
};

describe('validateBody', () => {
  test('returns trimmed known fields', () => {
    expect(validateBody({ name: '  abc ', priority: 'low' }, schema)).toEqual({
      name: 'abc', priority: 'low',
    });
  });

  test('lists every problem at once', () => {
    expect.assertions(2);
    try {
      validateBody({ priority: 'urgent', count: -1, extra: 1 }, schema);
    } catch (err) {
      expect(err.status).toBe(400);
      expect(err.details).toEqual([
        'name is required',
        'priority must be one of: low, high',
        'count must be >= 0',
        'Unknown field(s): extra',
      ]);
    }
  });

  test('rejects empty and too long strings', () => {
    expect(() => validateBody({ name: '   ' }, schema)).toThrow('Validation failed');
    expect(() => validateBody({ name: 'toolong' }, schema)).toThrow('Validation failed');
  });

  test('partial mode skips required check but needs at least one field', () => {
    expect(validateBody({ count: 3 }, schema, { partial: true })).toEqual({ count: 3 });
    expect(() => validateBody({}, schema, { partial: true })).toThrow('Nothing to update');
  });

  test('rejects a body that is not an object', () => {
    expect(() => validateBody([], schema)).toThrow('Request body must be a JSON object');
  });
});

describe('query helpers', () => {
  test('parseId accepts positive integers only', () => {
    expect(parseId('7')).toBe(7);
    expect(() => parseId('0')).toThrow();
    expect(() => parseId('abc')).toThrow();
    expect(() => parseId('1.5')).toThrow();
  });

  test('parseArchivedFilter maps query values', () => {
    expect(parseArchivedFilter(undefined)).toBe('active');
    expect(parseArchivedFilter('true')).toBe('archived');
    expect(parseArchivedFilter('all')).toBe('all');
    expect(() => parseArchivedFilter('yes')).toThrow();
  });

  test('parsePriorityFilter checks the value', () => {
    expect(parsePriorityFilter('high')).toBe('high');
    expect(parsePriorityFilter(undefined)).toBeUndefined();
    expect(() => parsePriorityFilter('urgent')).toThrow();
  });
});

test('toCamel converts snake_case keys', () => {
  expect(toCamel({ project_id: 1, archived_at: null, name: 'x' })).toEqual({
    projectId: 1, archivedAt: null, name: 'x',
  });
});
