const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'datheon_hmac_sha256_secret_2026';
const COOKIE_NAME = 'auth_session';
const TOKEN_TTL_SECONDS = 15 * 60; // 15 minutes short-lived access session

// Tracks rotated or logged-out token IDs (jti) so old tokens cannot be replayed
const revokedTokenIds = new Set();

// Signs an HMAC-SHA256 JWT with a cryptographic jti and sets an HTTP-only cookie
function issueSessionCookie(res, userPayload) {
  const jti = crypto.randomUUID();

  const token = jwt.sign(
    {
      email: userPayload.email,
      role: userPayload.role,
      jti
    },
    JWT_SECRET,
    {
      algorithm: 'HS256',
      expiresIn: TOKEN_TTL_SECONDS
    }
  );

  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,   // Blocks JavaScript (document.cookie) access against XSS
    secure: true,     // Transmitted over HTTPS only
    sameSite: 'lax',  // Mitigates CSRF attacks
    maxAge: TOKEN_TTL_SECONDS * 1000,
    path: '/'
  });

  return { token, jti };
}

// Middleware to verify cookie JWT signature, expiration, and rotation status
function requireSessionAuth(req, res, next) {
  const token = req.cookies?.[COOKIE_NAME];

  if (!token) {
    return res.status(401).json({
      error: 'Unauthorized: Missing authentication session cookie'
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });

    if (revokedTokenIds.has(decoded.jti)) {
      return res.status(401).json({
        error: 'Unauthorized: Session token has been rotated or revoked'
      });
    }

    req.user = decoded;
    return next();
  } catch (err) {
    return res.status(401).json({
      error: 'Unauthorized: Invalid or expired session token'
    });
  }
}

function revokeToken(jti) {
  if (jti) {
    revokedTokenIds.add(jti);
  }
}

module.exports = {
  COOKIE_NAME,
  issueSessionCookie,
  requireSessionAuth,
  revokeToken
};