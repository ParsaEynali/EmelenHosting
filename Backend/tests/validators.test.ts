import assert from 'node:assert/strict';
import test from 'node:test';
import {
  planUpdateSchema,
  registerSchema,
  validate,
} from '../src/validators/schemas.js';

test('register schema accepts valid input', () => {
  const result = validate(registerSchema, {
    email: 'USER@EXAMPLE.COM',
    password: 'TestPass123!',
    fullName: 'کاربر آزمایشی',
  });
  assert.equal(result.email, 'user@example.com');
});

test('register schema rejects short password', () => {
  assert.throws(() =>
    validate(registerSchema, {
      email: 'user@example.com',
      password: 'short',
      fullName: 'کاربر آزمایشی',
    }),
  );
});

test('plan update accepts configurable commercial values', () => {
  const result = validate(planUpdateSchema, {
    price: 1000,
    storageMb: 1024,
    ramMb: 512,
    isConfigured: true,
  });
  assert.equal(result.price, 1000);
  assert.equal(result.isConfigured, true);
});

test('plan update rejects negative resources', () => {
  assert.throws(() => validate(planUpdateSchema, { ramMb: -1 }));
});
