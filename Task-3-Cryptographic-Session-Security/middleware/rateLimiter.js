// In-memory store for sliding window request timestamps per client
const requestLogs = new Map();

function createSlidingWindowLimiter({ windowMs = 60 * 1000, maxRequests = 5 } = {}) {
  return (req, res, next) => {
    const now = Date.now();
    const windowStart = now - windowMs;

    // Identify client by IP address
    const clientKey = req.ip || req.socket?.remoteAddress || 'unknown-client';

    // Keep only timestamps inside the current sliding window
    const timestamps = (requestLogs.get(clientKey) || []).filter((ts) => ts > windowStart);

    if (timestamps.length >= maxRequests) {
      const oldestTimestamp = timestamps[0];
      const retryAfterSec = Math.ceil((oldestTimestamp + windowMs - now) / 1000);

      res.setHeader('X-RateLimit-Limit', maxRequests);
      res.setHeader('X-RateLimit-Remaining', 0);
      res.setHeader('Retry-After', Math.max(retryAfterSec, 1));

      return res.status(429).json({
        error: 'Too Many Requests: Rate limit exceeded. Try again later.'
      });
    }

    // Record current request timestamp
    timestamps.push(now);
    requestLogs.set(clientKey, timestamps);

    res.setHeader('X-RateLimit-Limit', maxRequests);
    res.setHeader('X-RateLimit-Remaining', maxRequests - timestamps.length);

    return next();
  };
}

// Helper to reset limiter store during automated tests
function resetRateLimiter() {
  requestLogs.clear();
}

module.exports = { createSlidingWindowLimiter, resetRateLimiter };