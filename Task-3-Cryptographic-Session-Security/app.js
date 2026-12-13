const crypto = require('crypto');
const express = require('express');
const cookieParser = require('cookie-parser');
const { createSlidingWindowLimiter } = require('./middleware/rateLimiter');
const {
  COOKIE_NAME,
  issueSessionCookie,
  requireSessionAuth,
  revokeToken
} = require('./middleware/sessionAuth');

const app = express();
app.use(express.json());
app.use(cookieParser());

// Helper: Hash password with scrypt + salt
function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

// Helper: Timing-safe password verification to prevent timing attacks
function verifyPassword(password, salt, storedHash) {
  const derivedHash = hashPassword(password, salt);
  return crypto.timingSafeEqual(
    Buffer.from(derivedHash, 'hex'),
    Buffer.from(storedHash, 'hex')
  );
}

// Mock user database with salted scrypt password hashes
const DEMO_SALT = 'datheon_static_demo_salt_2026';
const users = [
  {
    email: 'aarav.sharma@example.com',
    name: 'Aarav Sharma',
    role: 'student',
    appId: 'DT-2026-001',
    passwordHash: hashPassword('SecurePass@2026', DEMO_SALT)
  },
  {
    email: 'priya.verma@example.com',
    name: 'Priya Verma',
    role: 'student',
    appId: 'DT-2026-002',
    passwordHash: hashPassword('PriyaPass@2026', DEMO_SALT)
  }
];

// Sliding window rate limiter: max 5 requests per 60 seconds per IP
const idGuessingLimiter = createSlidingWindowLimiter({
  windowMs: 60 * 1000,
  maxRequests: 5
});

// 1. LOGIN ENDPOINT: Verifies credentials & sets HMAC-SHA256 JWT in HTTP-Only cookie
app.post('/api/v1/auth/login', (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const user = users.find((u) => u.email === email);
  if (!user || !verifyPassword(password, DEMO_SALT, user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  issueSessionCookie(res, { email: user.email, role: user.role });

  return res.status(200).json({
    status: 'authenticated',
    user: { email: user.email, name: user.name, role: user.role }
  });
});

// 2. TOKEN ROTATION ENDPOINT: Revokes old jti and issues a fresh signed cookie
app.post('/api/v1/auth/refresh', requireSessionAuth, (req, res) => {
  revokeToken(req.user.jti);
  issueSessionCookie(res, { email: req.user.email, role: req.user.role });

  return res.status(200).json({
    status: 'rotated',
    message: 'Session token rotated successfully'
  });
});

// 3. LOGOUT ENDPOINT: Revokes active token and clears cookie
app.post('/api/v1/auth/logout', requireSessionAuth, (req, res) => {
  revokeToken(req.user.jti);
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/'
  });

  return res.status(200).json({ status: 'logged_out' });
});

// 4. PROTECTED & RATE-LIMITED ENDPOINT: Stops brute-force ID guessing + enforces ownership
app.get('/api/v1/applications/:appId', idGuessingLimiter, requireSessionAuth, (req, res) => {
  const { appId } = req.params;
  const record = users.find((u) => u.appId === appId && u.email === req.user.email);

  if (!record) {
    return res.status(403).json({
      error: 'Forbidden: Access denied for this application ID'
    });
  }

  return res.status(200).json({
    status: 'success',
    data: {
      appId: record.appId,
      name: record.name,
      email: record.email,
      role: record.role
    }
  });
});

module.exports = { app };