const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const { body, param } = require('express-validator');
const User = require('../models/User');
const { authenticateToken } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { isStrongPassword, handleValidationErrors } = require('../middleware/validate');

const router = express.Router();

// Strict rate limiter on auth endpoints (/login, /register)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 1000 : 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again later.' }
});

// POST /api/register - Register a new user
router.post(
  '/register',
  authLimiter,
  [
    body('name')
      .trim()
      .isLength({ min: 2, max: 50 })
      .withMessage('Name must be between 2 and 50 characters.'),
    body('email')
      .trim()
      .isEmail()
      .withMessage('Please enter a valid email address.')
      .normalizeEmail(),
    body('password').custom(isStrongPassword),
    handleValidationErrors
  ],
  async (req, res, next) => {
    try {
      const { name, email, password } = req.body;
      const normalizedEmail = email.toLowerCase().trim();

      const existingUser = await User.findOne({ email: normalizedEmail });
      if (existingUser) {
        return res.status(409).json({
          error: 'An account with this email already exists.',
          fields: { email: 'An account with this email already exists.' }
        });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const newUser = new User({
        name: name.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        role: 'user'
      });

      await newUser.save();
      res.status(201).json({ message: 'Registration successful!' });
    } catch (error) {
      next(error);
    }
  }
);

// POST /api/login - Authenticate user and return JWT
router.post(
  '/login',
  authLimiter,
  [
    body('email')
      .trim()
      .isEmail()
      .withMessage('Please enter a valid email address.')
      .normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required.'),
    handleValidationErrors
  ],
  async (req, res, next) => {
    try {
      const { email, password } = req.body;
      const normalizedEmail = email.toLowerCase().trim();

      const user = await User.findOne({ email: normalizedEmail });
      if (!user) {
        return res.status(401).json({ error: 'Invalid email or password.' });
      }

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(401).json({ error: 'Invalid email or password.' });
      }

      const token = jwt.sign(
        { userId: user._id, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );

      res.json({
        token,
        email: user.email,
        name: user.name,
        role: user.role,
        profilePic: user.profilePic
      });
    } catch (error) {
      next(error);
    }
  }
);

// GET /api/profile - Get logged-in user's profile
router.get('/profile', authenticateToken, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId).select('-password');
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }
    res.json(user);
  } catch (error) {
    next(error);
  }
});

// PUT /api/profile - Update name and bio
router.put(
  '/profile',
  authenticateToken,
  [
    body('name')
      .trim()
      .isLength({ min: 2, max: 50 })
      .withMessage('Name must be between 2 and 50 characters.'),
    body('bio')
      .optional()
      .isString()
      .isLength({ max: 300 })
      .withMessage('Bio must be at most 300 characters.'),
    handleValidationErrors
  ],
  async (req, res, next) => {
    try {
      const { name, bio } = req.body;

      const user = await User.findByIdAndUpdate(
        req.user.userId,
        { name: name.trim(), bio: bio ?? '' },
        { new: true, runValidators: true }
      ).select('-password');

      if (!user) {
        return res.status(404).json({ error: 'User not found.' });
      }

      res.json({ message: 'Profile updated successfully.', user });
    } catch (error) {
      next(error);
    }
  }
);

// PUT /api/profile/avatar - Upload profile picture using multer
router.put('/profile/avatar', authenticateToken, upload.single('avatar'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please select an image file to upload.' });
    }

    const profilePic = `/uploads/${req.file.filename}`;
    const user = await User.findByIdAndUpdate(
      req.user.userId,
      { profilePic },
      { new: true }
    ).select('-password');

    res.json({ message: 'Profile picture updated!', user });
  } catch (error) {
    next(error);
  }
});

// PUT /api/change-password - Change password after verifying current password
router.put(
  '/change-password',
  authenticateToken,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required.'),
    body('newPassword').custom(isStrongPassword),
    handleValidationErrors
  ],
  async (req, res, next) => {
    try {
      const { currentPassword, newPassword } = req.body;

      const user = await User.findById(req.user.userId);
      if (!user) {
        return res.status(404).json({ error: 'User not found.' });
      }

      const isMatch = await bcrypt.compare(currentPassword, user.password);
      if (!isMatch) {
        return res.status(400).json({
          error: 'Incorrect current password.',
          fields: { currentPassword: 'Incorrect current password.' }
        });
      }

      if (currentPassword === newPassword) {
        return res.status(400).json({
          error: 'New password must differ from your current password.',
          fields: { newPassword: 'New password must differ from your current password.' }
        });
      }

      user.password = await bcrypt.hash(newPassword, 10);
      await user.save();

      res.json({ message: 'Password changed successfully.' });
    } catch (error) {
      next(error);
    }
  }
);

const addressValidation = [
  body('label')
    .trim()
    .isLength({ min: 1, max: 40 })
    .withMessage('Address label is required (max 40 characters).'),
  body('street')
    .trim()
    .isLength({ min: 3, max: 120 })
    .withMessage('Street address must be between 3 and 120 characters.'),
  body('city')
    .trim()
    .isLength({ min: 2, max: 60 })
    .withMessage('City must be between 2 and 60 characters.'),
  body('state')
    .trim()
    .isLength({ min: 2, max: 60 })
    .withMessage('State must be between 2 and 60 characters.'),
  body('postalCode')
    .trim()
    .matches(/^[A-Za-z0-9\s-]{4,10}$/)
    .withMessage('Postal code must be 4 to 10 alphanumeric characters.'),
  body('phone')
    .trim()
    .matches(/^\d{10,15}$/)
    .withMessage('Phone number must be 10 to 15 digits.'),
  handleValidationErrors
];

// GET /api/profile/addresses - List saved delivery addresses
router.get('/profile/addresses', authenticateToken, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId).select('addresses');
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }
    res.json(user.addresses || []);
  } catch (error) {
    next(error);
  }
});

// POST /api/profile/addresses - Add a new delivery address
router.post(
  '/profile/addresses',
  authenticateToken,
  addressValidation,
  async (req, res, next) => {
    try {
      const user = await User.findById(req.user.userId);
      if (!user) {
        return res.status(404).json({ error: 'User not found.' });
      }

      const { label, street, city, state, postalCode, phone, isDefault } = req.body;
      const makeDefault = Boolean(isDefault) || user.addresses.length === 0;

      if (makeDefault) {
        user.addresses.forEach((addr) => {
          addr.isDefault = false;
        });
      }

      user.addresses.push({
        label: label.trim(),
        street: street.trim(),
        city: city.trim(),
        state: state.trim(),
        postalCode: postalCode.trim(),
        phone: phone.trim(),
        isDefault: makeDefault
      });

      await user.save();
      res.status(201).json(user.addresses);
    } catch (error) {
      next(error);
    }
  }
);

// PUT /api/profile/addresses/:id - Update a saved delivery address
router.put(
  '/profile/addresses/:id',
  authenticateToken,
  [param('id').isMongoId().withMessage('Invalid address ID.'), ...addressValidation],
  async (req, res, next) => {
    try {
      const user = await User.findById(req.user.userId);
      if (!user) {
        return res.status(404).json({ error: 'User not found.' });
      }

      const addr = user.addresses.id(req.params.id);
      if (!addr) {
        return res.status(404).json({ error: 'Address not found.' });
      }

      const { label, street, city, state, postalCode, phone, isDefault } = req.body;
      if (isDefault) {
        user.addresses.forEach((a) => {
          a.isDefault = false;
        });
      }

      addr.label = label.trim();
      addr.street = street.trim();
      addr.city = city.trim();
      addr.state = state.trim();
      addr.postalCode = postalCode.trim();
      addr.phone = phone.trim();
      if (isDefault !== undefined) {
        addr.isDefault = Boolean(isDefault);
      }

      await user.save();
      res.json(user.addresses);
    } catch (error) {
      next(error);
    }
  }
);

// DELETE /api/profile/addresses/:id - Delete a saved delivery address
router.delete(
  '/profile/addresses/:id',
  authenticateToken,
  [param('id').isMongoId().withMessage('Invalid address ID.'), handleValidationErrors],
  async (req, res, next) => {
    try {
      const user = await User.findById(req.user.userId);
      if (!user) {
        return res.status(404).json({ error: 'User not found.' });
      }

      const addr = user.addresses.id(req.params.id);
      if (!addr) {
        return res.status(404).json({ error: 'Address not found.' });
      }

      const wasDefault = addr.isDefault;
      addr.deleteOne();

      if (wasDefault && user.addresses.length > 0) {
        user.addresses[0].isDefault = true;
      }

      await user.save();
      res.json(user.addresses);
    } catch (error) {
      next(error);
    }
  }
);

// PUT /api/profile/addresses/:id/default - Set a saved address as default
router.put(
  '/profile/addresses/:id/default',
  authenticateToken,
  [param('id').isMongoId().withMessage('Invalid address ID.'), handleValidationErrors],
  async (req, res, next) => {
    try {
      const user = await User.findById(req.user.userId);
      if (!user) {
        return res.status(404).json({ error: 'User not found.' });
      }

      const addr = user.addresses.id(req.params.id);
      if (!addr) {
        return res.status(404).json({ error: 'Address not found.' });
      }

      user.addresses.forEach((a) => {
        a.isDefault = a._id.toString() === req.params.id;
      });

      await user.save();
      res.json(user.addresses);
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
