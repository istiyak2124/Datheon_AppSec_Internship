const request = require('supertest');
const jwt = require('jsonwebtoken');
const { app } = require('./app');
const { JWT_SECRET } = require('./middleware/auth');

// Generate valid JWT tokens for two separate users
const userAToken = jwt.sign({ email: 'aarav.sharma@example.com' }, JWT_SECRET, { expiresIn: '1h' });
const userBToken = jwt.sign({ email: 'priya.verma@example.com' }, JWT_SECRET, { expiresIn: '1h' });

describe('BOLA / IDOR Authorization Security Tests', () => {
  test('1. Rejects unauthenticated request without token (401 Unauthorized)', async () => {
    const res = await request(app).get('/api/v1/applications/DT-2026-001');
    expect(res.statusCode).toBe(401);
    expect(res.body.data).toBeUndefined();
  });

  test('2. Rejects tampered or invalid JWT token (401 Unauthorized)', async () => {
    const res = await request(app)
      .get('/api/v1/applications/DT-2026-001')
      .set('Authorization', 'Bearer invalid.tampered.token');
    expect(res.statusCode).toBe(401);
  });

  test('3. Allows authenticated User A to access their own record (200 OK)', async () => {
    const res = await request(app)
      .get('/api/v1/applications/DT-2026-001')
      .set('Authorization', `Bearer ${userAToken}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.name).toBe('Aarav Sharma');
    expect(res.body.data.ownerEmail).toBe('aarav.sharma@example.com');
  });

  test('4. Blocks User A from reading User B record - IDOR Prevented (403 Forbidden)', async () => {
    const res = await request(app)
      .get('/api/v1/applications/DT-2026-002')
      .set('Authorization', `Bearer ${userAToken}`);
    expect(res.statusCode).toBe(403);
    expect(res.body.data).toBeUndefined();
  });

  test('5. Allows User B to access their own record (200 OK)', async () => {
    const res = await request(app)
      .get('/api/v1/applications/DT-2026-002')
      .set('Authorization', `Bearer ${userBToken}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.name).toBe('Priya Verma');
  });
});