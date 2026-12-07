const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'datheon_super_secret_key_2026';

// Defensive Authentication Middleware
function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      error: 'Unauthorized: Missing or malformed authentication token'
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = { email: decoded.email };
    return next();
  } catch (err) {
    return res.status(401).json({
      error: 'Unauthorized: Invalid or expired token'
    });
  }
}

module.exports = { requireAuth, JWT_SECRET };