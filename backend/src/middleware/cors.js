// Lets the React frontend call the API from another address (for example
// http://localhost:5173 during development). CORS_ORIGIN controls who may call.
const config = require('../config');

const allowed = config.corsOrigin.split(',').map((origin) => origin.trim());

function cors(req, res, next) {
  const origin = req.headers.origin;
  if (allowed.includes('*')) {
    res.setHeader('Access-Control-Allow-Origin', '*');
  } else if (origin && allowed.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  return next();
}

module.exports = cors;
