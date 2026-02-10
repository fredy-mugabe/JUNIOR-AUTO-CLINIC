const session = require('express-session');

// Memory store for Phase 2 (can upgrade to Redis/DB later)
const sessionMiddleware = session({
  secret: process.env.SESSION_SECRET || 'change-me-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production', // HTTPS only in production
    maxAge: 24 * 60 * 60 * 1000, // 24 hours (idle timeout TBD per PRD clarification)
    sameSite: 'lax',
  },
  name: 'garage.sid', // Custom session name
});

module.exports = sessionMiddleware;
