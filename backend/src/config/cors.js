/**
 * Builds the CORS origin check shared by Express and Socket.IO.
 * Supports comma-separated CLIENT_URL values plus known project Vercel/local origins.
 */
const normalizeOrigin = (value) => value.trim().replace(/\/+$/, '');

const configuredOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map(normalizeOrigin)
  .filter(Boolean);

const defaultOrigins = [
  'http://localhost:5173',
  'https://online-auction-sytem-mvb2.vercel.app',
  'https://auction-frontend.onrender.com',
];

const allowedOrigins = new Set([...defaultOrigins, ...configuredOrigins]);

const isOriginAllowed = (origin) => {
  // Allow non-browser tools (curl, Postman, Render health checks)
  if (!origin) return true;
  const clean = normalizeOrigin(origin);
  if (allowedOrigins.has(clean)) return true;
  // Allow Vercel preview deployments for this repo
  if (/^https:\/\/online-auction-sytem[a-z0-9-]*\.vercel\.app$/i.test(clean)) {
    return true;
  }
  return false;
};

const corsOriginHandler = (origin, callback) => {
  if (isOriginAllowed(origin)) {
    return callback(null, true);
  }
  return callback(new Error('Not allowed by CORS'));
};

module.exports = {
  isOriginAllowed,
  corsOriginHandler,
};
