const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\d{10,15}$/;
const POSTAL_REGEX = /^[A-Za-z0-9\s-]{4,10}$/;

export const WEAK_PASSWORDS = new Set([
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

export function validateName(name) {
  const trimmed = (name || '').trim();
  if (trimmed.length < 2 || trimmed.length > 50) {
    return 'Name must be between 2 and 50 characters.';
  }
  return '';
}

export function validateEmail(email) {
  const trimmed = (email || '').trim();
  if (!EMAIL_REGEX.test(trimmed)) {
    return 'Please enter a valid email address.';
  }
  return '';
}

export function validatePassword(password) {
  if (!password || password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password must contain at least one letter and one number.';
  }
  if (WEAK_PASSWORDS.has(password.toLowerCase())) {
    return 'This password is too common. Please choose a stronger password.';
  }
  return '';
}

export function getPasswordStrength(password) {
  if (!password) return { label: '', level: 0 };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Za-z]/.test(password) && /[0-9]/.test(password)) score += 1;
  if (password.length >= 12 || /[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) return { label: 'Weak', level: 1 };
  if (score === 2) return { label: 'Fair', level: 2 };
  return { label: 'Strong', level: 3 };
}

export function validatePhone(phone) {
  if (!PHONE_REGEX.test((phone || '').trim())) {
    return 'Phone number must be 10 to 15 digits.';
  }
  return '';
}

export function validatePostalCode(postalCode) {
  if (!POSTAL_REGEX.test((postalCode || '').trim())) {
    return 'Postal code must be 4 to 10 alphanumeric characters.';
  }
  return '';
}

export function validateAddress(addr, requireLabel = false) {
  const errors = {};
  if (requireLabel) {
    const label = (addr.label || '').trim();
    if (!label || label.length > 40) {
      errors.label = 'Address label is required (max 40 characters).';
    }
  }
  const street = (addr.street || '').trim();
  if (street.length < 3 || street.length > 120) {
    errors.street = 'Street address must be between 3 and 120 characters.';
  }
  const city = (addr.city || '').trim();
  if (city.length < 2 || city.length > 60) {
    errors.city = 'City must be between 2 and 60 characters.';
  }
  const state = (addr.state || '').trim();
  if (state.length < 2 || state.length > 60) {
    errors.state = 'State must be between 2 and 60 characters.';
  }
  const postalErr = validatePostalCode(addr.postalCode);
  if (postalErr) errors.postalCode = postalErr;

  if (addr.phone !== undefined) {
    const phoneErr = validatePhone(addr.phone);
    if (phoneErr) errors.phone = phoneErr;
  }

  return errors;
}

export function validateProduct(form) {
  const errors = {};
  const name = (form.name || '').trim();
  if (name.length < 2 || name.length > 100) {
    errors.name = 'Product name must be between 2 and 100 characters.';
  }
  const desc = (form.description || '').trim();
  if (desc.length < 5 || desc.length > 2000) {
    errors.description = 'Description must be between 5 and 2000 characters.';
  }
  const price = Number(form.price);
  if (form.price === '' || Number.isNaN(price) || price < 0) {
    errors.price = 'Price must be a valid non-negative number.';
  }
  const cat = (form.category || '').trim();
  if (cat.length < 2 || cat.length > 50) {
    errors.category = 'Category must be between 2 and 50 characters.';
  }
  const stock = Number(form.stock);
  if (form.stock === '' || !Number.isInteger(stock) || stock < 0) {
    errors.stock = 'Stock must be a non-negative integer.';
  }
  return errors;
}
