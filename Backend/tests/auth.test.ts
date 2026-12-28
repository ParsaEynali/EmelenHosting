import assert from 'node:assert/strict';
import test from 'node:test';

process.env.JWT_SECRET = 'unit-test-secret-with-at-least-32-characters';

const {
  hashPassword,
  hashToken,
  signAccessToken,
  verifyAccessToken,
  verifyPassword,
} = await import('../src/utils/auth.js');

test('password hash verifies correct password only', async () => {
  const passwordHash = await hashPassword('TestPass123!');
  assert.equal(await verifyPassword('TestPass123!', passwordHash), true);
  assert.equal(await verifyPassword('WrongPass123!', passwordHash), false);
});

test('access token contains user and role', () => {
  const token = signAccessToken({ id: 'user-id', role: 'ADMIN' });
  const payload = verifyAccessToken(token);
  assert.equal(payload.id, 'user-id');
  assert.equal(payload.role, 'ADMIN');
});

test('token hash is deterministic', () => {
  assert.equal(hashToken('same-token'), hashToken('same-token'));
  assert.notEqual(hashToken('first-token'), hashToken('second-token'));
});
