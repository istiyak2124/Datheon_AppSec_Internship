const request = require('supertest');
const { app } = require('./app');
const { resetRateLimiter } = require('./middleware/rateLimiter');

beforeEach(() => {
  resetRateLimiter();
});

describe('Task 3: Cryptographic Session Security & Rate-Limiting Tests', () => {
  test('1. Login sets HttpOnly, Secure, SameSite=Lax cookie and does NOT leak token in JSON body', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'aarav.sharma@example.com', password: 'SecurePass@2026' });

    expect(res.statusCode).toBe(200);
    expect(res.body.token).toBeUndefined(); // Prevents accidental localStorage usage

    const cookies = res.headers['set-cookie'];
    expect(cookies).toBeDefined();
    expect(cookies[0]).toMatch(/auth_session=/);
    expect(cookies[0]).toMatch(/HttpOnly/);
    expect(cookies[0]).toMatch(/Secure/);
    expect(cookies[0]).toMatch(/SameSite=Lax/);
  });

  test('2. Protected route rejects unauthenticated request (401 Unauthorized)', async () => {
    const res = await request(app).get('/api/v1/applications/DT-2026-001');
    expect(res.statusCode).toBe(401);
  });

  test('3. Authenticated user can access own record (200) but is blocked from another ID (403)', async () => {
    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'aarav.sharma@example.com', password: 'SecurePass@2026' });

    const cookie = loginRes.headers['set-cookie'][0].split(';')[0];

    const ownRes = await request(app)
      .get('/api/v1/applications/DT-2026-001')
      .set('Cookie', cookie);
    expect(ownRes.statusCode).toBe(200);
    expect(ownRes.body.data.name).toBe('Aarav Sharma');

    const otherRes = await request(app)
      .get('/api/v1/applications/DT-2026-002')
      .set('Cookie', cookie);
    expect(otherRes.statusCode).toBe(403);
  });

  test('4. Token rotation issues a new cookie and revokes the old token against replay', async () => {
    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'aarav.sharma@example.com', password: 'SecurePass@2026' });

    const oldCookie = loginRes.headers['set-cookie'][0].split(';')[0];

    const refreshRes = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', oldCookie);

    expect(refreshRes.statusCode).toBe(200);
    const newCookie = refreshRes.headers['set-cookie'][0].split(';')[0];
    expect(newCookie).not.toBe(oldCookie);

    // Replaying the old rotated cookie must fail with 401
    const replayRes = await request(app)
      .get('/api/v1/applications/DT-2026-001')
      .set('Cookie', oldCookie);
    expect(replayRes.statusCode).toBe(401);

    // New rotated cookie must work with 200
    const validRes = await request(app)
      .get('/api/v1/applications/DT-2026-001')
      .set('Cookie', newCookie);
    expect(validRes.statusCode).toBe(200);
  });

  test('5. Sliding window rate limiter attaches headers and blocks 6th rapid request with 429', async () => {
    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'aarav.sharma@example.com', password: 'SecurePass@2026' });

    const cookie = loginRes.headers['set-cookie'][0].split(';')[0];

    // Send 5 allowed requests
    for (let i = 1; i <= 5; i++) {
      const res = await request(app)
        .get(`/api/v1/applications/DT-2026-00${i}`)
        .set('Cookie', cookie);

      expect(res.headers['x-ratelimit-limit']).toBe('5');
      expect(res.headers['x-ratelimit-remaining']).toBe(String(5 - i));
      expect(res.statusCode).not.toBe(429);
    }

    // 6th rapid request must be throttled with 429 Too Many Requests
    const blockedRes = await request(app)
      .get('/api/v1/applications/DT-2026-006')
      .set('Cookie', cookie);

    expect(blockedRes.statusCode).toBe(429);
    expect(blockedRes.headers['x-ratelimit-remaining']).toBe('0');
    expect(blockedRes.headers['retry-after']).toBeDefined();
  });
});