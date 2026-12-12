// PostgreSQL columns use snake_case, the JSON API uses camelCase.
// These helpers convert database rows before they are sent to the client.

function snakeToCamel(key) {
  return key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
}

function toCamel(row) {
  if (row === null || row === undefined) return row;
  const result = {};
  for (const [key, value] of Object.entries(row)) {
    result[snakeToCamel(key)] = value;
  }
  return result;
}

const rowsToCamel = (rows) => rows.map(toCamel);

module.exports = { snakeToCamel, toCamel, rowsToCamel };
