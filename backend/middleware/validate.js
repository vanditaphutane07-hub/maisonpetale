const { validationResult } = require('express-validator');

// Common weak passwords to reject
const WEAK_PASSWORDS = new Set([
  'password1',
  'password123',
  '12345678',
  '123456789',
  'qwerty123',
  'admin123',
  'letmein1',
  'welcome1',
  'abc12345',
  'iloveyou1'
]);

/**
 * Checks if a password meets strength rules:
 * min 8 chars, at least 1 letter, at least 1 number, not in weak list.
 */
function isStrongPassword(value) {
  if (typeof value !== 'string' || value.length < 8) {
    throw new Error('Password must be at least 8 characters long.');
  }
  if (!/[A-Za-z]/.test(value) || !/[0-9]/.test(value)) {
    throw new Error('Password must contain at least one letter and one number.');
  }
  if (WEAK_PASSWORDS.has(value.toLowerCase())) {
    throw new Error('This password is too common. Please choose a stronger password.');
  }
  return true;
}

/**
 * Express middleware that checks validationResult(req) and returns
 * consistent { error, fields } JSON on failure.
 */
function handleValidationErrors(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  const fields = {};
  let firstError = 'Validation failed.';

  for (const err of result.array({ onlyFirstError: true })) {
    const fieldName = err.path || err.param || 'general';
    if (!fields[fieldName]) {
      fields[fieldName] = err.msg;
    }
    if (firstError === 'Validation failed.') {
      firstError = err.msg;
    }
  }

  return res.status(400).json({ error: firstError, fields });
}

module.exports = {
  WEAK_PASSWORDS,
  isStrongPassword,
  handleValidationErrors
};
