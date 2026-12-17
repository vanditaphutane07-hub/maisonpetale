const express = require('express');
const { body, param } = require('express-validator');
const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');
const { authenticateToken, isAdmin } = require('../middleware/auth');
const { handleValidationErrors } = require('../middleware/validate');

const router = express.Router();

// GET /api/admin/stats - Dashboard summary metrics (Admin only)
router.get('/stats', authenticateToken, isAdmin, async (req, res, next) => {
  try {
    const [totalUsers, totalProducts, totalOrders, revenueAgg] = await Promise.all([
      User.countDocuments(),
      Product.countDocuments(),
      Order.countDocuments(),
      Order.aggregate([
        { $match: { status: { $ne: 'Cancelled' } } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } }
      ])
    ]);

    const totalRevenue = revenueAgg.length > 0 ? Number(revenueAgg[0].total.toFixed(2)) : 0;

    res.json({
      totalUsers,
      totalProducts,
      totalOrders,
      totalRevenue
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/users - List all users (Admin only)
router.get('/users', authenticateToken, isAdmin, async (req, res, next) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    next(error);
  }
});

// PUT /api/admin/users/:id/role - Toggle or set a user's role (Admin only)
router.put(
  '/users/:id/role',
  authenticateToken,
  isAdmin,
  [
    param('id').isMongoId().withMessage('Invalid user ID.'),
    body('role')
      .isIn(['user', 'admin'])
      .withMessage('Role must be either "user" or "admin".'),
    handleValidationErrors
  ],
  async (req, res, next) => {
    try {
      const { role } = req.body;

      if (req.params.id === req.user.userId && role !== 'admin') {
        return res.status(400).json({ error: 'You cannot demote your own admin account.' });
      }

      const user = await User.findByIdAndUpdate(
        req.params.id,
        { role },
        { new: true }
      ).select('-password');

      if (!user) {
        return res.status(404).json({ error: 'User not found.' });
      }

      res.json(user);
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
