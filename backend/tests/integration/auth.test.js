// Integration tests for authentication, session restore, and rate limiting.
// Covers T-AUTH-01 through T-AUTH-10.
const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../../src/app');
const User = require('../../src/models/User');
const { createUser } = require('../helpers/testHelpers');
const { ROLES } = require('../../src/utils/constants');

describe('Auth endpoints', () => {
  test('T-AUTH-01 & T-AUTH-02 & T-AUTH-10: register creates requester, ignores role, hashes password', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Ananya Rao',
      email: 'ananya@example.com',
      password: 'Password123',
      role: 'admin'
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.role).toBe(ROLES.REQUESTER);
    expect(res.body.data.user.passwordHash).toBeUndefined();

    const stored = await User.findOne({ email: 'ananya@example.com' }).select('+passwordHash');
    expect(stored.passwordHash).toMatch(/^\$2/);
    expect(stored.passwordHash).not.toBe('Password123');
  });

  test('T-AUTH-03: register with existing email in different case returns 409 DUPLICATE_EMAIL', async () => {
    await createUser({ email: 'ananya@example.com' });
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Ananya Two',
      email: 'ANANYA@EXAMPLE.COM',
      password: 'Password123'
    });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DUPLICATE_EMAIL');
  });

  test('T-AUTH-04: register with weak password returns 400 with details on password', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Ananya',
      email: 'weak@example.com',
      password: 'short'
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details.some((d) => d.field === 'password')).toBe(true);
  });

  test('T-AUTH-05 & T-AUTH-06: login succeeds and updates lastLoginAt; wrong creds return identical 401', async () => {
    await createUser({ email: 'ravi@example.com', password: 'Password123' });

    const okRes = await request(app).post('/api/v1/auth/login').send({
      email: 'ravi@example.com',
      password: 'Password123'
    });
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.user.lastLoginAt).toBeTruthy();

    const wrongPass = await request(app).post('/api/v1/auth/login').send({
      email: 'ravi@example.com',
      password: 'WrongPassword1'
    });
    const unknownEmail = await request(app).post('/api/v1/auth/login').send({
      email: 'nobody@example.com',
      password: 'WrongPassword1'
    });

    expect(wrongPass.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPass.body.error.code).toBe('INVALID_CREDENTIALS');
    expect(unknownEmail.body.error.code).toBe('INVALID_CREDENTIALS');
    expect(wrongPass.body.error.message).toBe(unknownEmail.body.error.message);
  });

  test('T-AUTH-07: deactivated user gets 403 at login and 401 on existing token', async () => {
    const user = await createUser({ email: 'disabled@example.com', password: 'Password123', isActive: true });
    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: 'disabled@example.com',
      password: 'Password123'
    });
    const token = loginRes.body.data.token;

    user.isActive = false;
    await user.save();

    const blockedLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'disabled@example.com',
      password: 'Password123'
    });
    expect(blockedLogin.status).toBe(403);
    expect(blockedLogin.body.error.code).toBe('ACCOUNT_DISABLED');

    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(meRes.status).toBe(401);
  });

  test('T-AUTH-08: missing, malformed, and expired tokens return 401 with specific codes', async () => {
    const missing = await request(app).get('/api/v1/auth/me');
    expect(missing.status).toBe(401);
    expect(missing.body.error.code).toBe('TOKEN_MISSING');

    const invalid = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer not.a.valid.token');
    expect(invalid.status).toBe(401);
    expect(invalid.body.error.code).toBe('TOKEN_INVALID');

    const expiredToken = jwt.sign({ sub: '665f1a9c9b1e8a0012a3a002' }, process.env.JWT_SECRET, {
      expiresIn: -10
    });
    const expired = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`);
    expect(expired.status).toBe(401);
    expect(expired.body.error.code).toBe('TOKEN_EXPIRED');
  });
});
