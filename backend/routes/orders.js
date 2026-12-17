const express = require('express');
const mongoose = require('mongoose');
const { body, param } = require('express-validator');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const { authenticateToken, isAdmin } = require('../middleware/auth');
const { handleValidationErrors } = require('../middleware/validate');

const router = express.Router();

function generateOrderNumber() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `ORD-${y}${m}${d}-${rand}`;
}

const orderValidation = [
  body('customerDetails.name')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Customer name must be between 2 and 50 characters.'),
  body('customerDetails.email')
    .trim()
    .isEmail()
    .withMessage('Please enter a valid customer email.')
    .normalizeEmail(),
  body('customerDetails.phone')
    .trim()
    .matches(/^\d{10,15}$/)
    .withMessage('Phone number must be 10 to 15 digits.'),
  body('deliveryAddress.street')
    .trim()
    .isLength({ min: 3, max: 120 })
    .withMessage('Street address must be between 3 and 120 characters.'),
  body('deliveryAddress.city')
    .trim()
    .isLength({ min: 2, max: 60 })
    .withMessage('City must be between 2 and 60 characters.'),
  body('deliveryAddress.state')
    .trim()
    .isLength({ min: 2, max: 60 })
    .withMessage('State must be between 2 and 60 characters.'),
  body('deliveryAddress.postalCode')
    .trim()
    .matches(/^[A-Za-z0-9\s-]{4,10}$/)
    .withMessage('Postal code must be 4 to 10 alphanumeric characters.'),
  handleValidationErrors
];

// Atomic stock decrement with rollback if any item lacks stock
async function placeOrderAtomic(userId, customerDetails, deliveryAddress) {
  const cart = await Cart.findOne({ userId }).populate('items.productId');
  if (!cart || cart.items.length === 0) {
    const err = new Error('Your cart is empty.');
    err.status = 400;
    throw err;
  }

  const validItems = cart.items.filter((item) => item.productId !== null);
  if (validItems.length === 0) {
    const err = new Error('No valid products found in your cart.');
    err.status = 400;
    throw err;
  }

  const decremented = [];
  const insufficient = [];

  for (const item of validItems) {
    const updated = await Product.findOneAndUpdate(
      { _id: item.productId._id, stock: { $gte: item.quantity } },
      { $inc: { stock: -item.quantity } },
      { new: true }
    );
    if (!updated) {
      insufficient.push(item.productId.name);
    } else {
      decremented.push({ productId: item.productId._id, quantity: item.quantity });
    }
  }

  if (insufficient.length > 0) {
    // Roll back any items that were already decremented
    for (const d of decremented) {
      await Product.findByIdAndUpdate(d.productId, { $inc: { stock: d.quantity } });
    }
    const err = new Error(`Insufficient stock for: ${insufficient.join(', ')}`);
    err.status = 409;
    throw err;
  }

  const orderItems = validItems.map((item) => ({
    productId: item.productId._id,
    name: item.productId.name,
    price: item.productId.price,
    quantity: item.quantity,
    image: item.productId.image || ''
  }));

  const totalAmount = orderItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const now = new Date();
  const order = new Order({
    orderNumber: generateOrderNumber(),
    userId,
    customerDetails,
    deliveryAddress,
    items: orderItems,
    totalAmount: Number(totalAmount.toFixed(2)),
    status: 'Placed',
    statusHistory: [{ status: 'Placed', at: now }]
  });

  await order.save();
  cart.items = [];
  await cart.save();

  return order;
}

// POST /api/orders - Place order inside a transaction when supported, else atomic fallback
router.post('/', authenticateToken, orderValidation, async (req, res, next) => {
  const { customerDetails, deliveryAddress } = req.body;
  let session;

  try {
    session = await mongoose.startSession();
    let createdOrder;

    try {
      await session.withTransaction(async () => {
        const cart = await Cart.findOne({ userId: req.user.userId })
          .populate('items.productId')
          .session(session);

        if (!cart || cart.items.length === 0) {
          const err = new Error('Your cart is empty.');
          err.status = 400;
          throw err;
        }

        const validItems = cart.items.filter((item) => item.productId !== null);
        if (validItems.length === 0) {
          const err = new Error('No valid products found in your cart.');
          err.status = 400;
          throw err;
        }

        const insufficient = [];
        for (const item of validItems) {
          const updated = await Product.findOneAndUpdate(
            { _id: item.productId._id, stock: { $gte: item.quantity } },
            { $inc: { stock: -item.quantity } },
            { new: true, session }
          );
          if (!updated) {
            insufficient.push(item.productId.name);
          }
        }

        if (insufficient.length > 0) {
          const err = new Error(`Insufficient stock for: ${insufficient.join(', ')}`);
          err.status = 409;
          throw err;
        }

        const orderItems = validItems.map((item) => ({
          productId: item.productId._id,
          name: item.productId.name,
          price: item.productId.price,
          quantity: item.quantity,
          image: item.productId.image || ''
        }));

        const totalAmount = orderItems.reduce(
          (sum, item) => sum + item.price * item.quantity,
          0
        );

        const now = new Date();
        const order = new Order({
          orderNumber: generateOrderNumber(),
          userId: req.user.userId,
          customerDetails,
          deliveryAddress,
          items: orderItems,
          totalAmount: Number(totalAmount.toFixed(2)),
          status: 'Placed',
          statusHistory: [{ status: 'Placed', at: now }]
        });

        await order.save({ session });
        cart.items = [];
        await cart.save({ session });
        createdOrder = order;
      });

      return res.status(201).json(createdOrder);
    } catch (txErr) {
      // Fallback to atomic findOneAndUpdate when MongoDB is standalone (no replica set)
      const isNoReplicaSet =
        txErr.code === 20 ||
        txErr.codeName === 'IllegalOperation' ||
        (txErr.message && txErr.message.includes('Transaction numbers are only allowed'));

      if (isNoReplicaSet) {
        const order = await placeOrderAtomic(req.user.userId, customerDetails, deliveryAddress);
        return res.status(201).json(order);
      }
      throw txErr;
    }
  } catch (error) {
    next(error);
  } finally {
    if (session) {
      await session.endSession();
    }
  }
});

// GET /api/orders - Get logged-in user's order history
router.get('/', authenticateToken, async (req, res, next) => {
  try {
    const orders = await Order.find({ userId: req.user.userId }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    next(error);
  }
});

// GET /api/orders/all - Get all orders (Admin only)
router.get('/all', authenticateToken, isAdmin, async (req, res, next) => {
  try {
    const orders = await Order.find()
      .populate('userId', 'name email')
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    next(error);
  }
});

// GET /api/orders/:id - Get single order (owner or admin only)
router.get(
  '/:id',
  authenticateToken,
  [param('id').isMongoId().withMessage('Invalid order ID.'), handleValidationErrors],
  async (req, res, next) => {
    try {
      const order = await Order.findById(req.params.id);
      if (!order) {
        return res.status(404).json({ error: 'Order not found.' });
      }
      const isOwner = order.userId.toString() === req.user.userId;
      if (!isOwner && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Access denied.' });
      }
      res.json(order);
    } catch (error) {
      next(error);
    }
  }
);

// PUT /api/orders/:id/cancel - Cancel own order if Placed or Processing, restoring stock
router.put(
  '/:id/cancel',
  authenticateToken,
  [param('id').isMongoId().withMessage('Invalid order ID.'), handleValidationErrors],
  async (req, res, next) => {
    try {
      const order = await Order.findById(req.params.id);
      if (!order) {
        return res.status(404).json({ error: 'Order not found.' });
      }
      if (order.userId.toString() !== req.user.userId) {
        return res.status(403).json({ error: 'Only the order owner can cancel this order.' });
      }
      if (!['Placed', 'Processing'].includes(order.status)) {
        return res.status(400).json({
          error: `Order cannot be cancelled once it is ${order.status}.`
        });
      }

      for (const item of order.items) {
        if (item.productId) {
          await Product.findByIdAndUpdate(item.productId, {
            $inc: { stock: item.quantity }
          });
        }
      }

      order.status = 'Cancelled';
      order.statusHistory.push({ status: 'Cancelled', at: new Date() });
      await order.save();

      res.json(order);
    } catch (error) {
      next(error);
    }
  }
);

const VALID_TRANSITIONS = {
  Placed: ['Processing', 'Shipped', 'Cancelled'],
  Processing: ['Shipped', 'Delivered', 'Cancelled'],
  Shipped: ['Delivered'],
  Delivered: [],
  Cancelled: []
};

// PUT /api/orders/:id/status - Update order status (Admin only)
router.put(
  '/:id/status',
  authenticateToken,
  isAdmin,
  [
    param('id').isMongoId().withMessage('Invalid order ID.'),
    body('status')
      .isIn(['Placed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'])
      .withMessage('Invalid order status.'),
    handleValidationErrors
  ],
  async (req, res, next) => {
    try {
      const { status } = req.body;
      const order = await Order.findById(req.params.id);

      if (!order) {
        return res.status(404).json({ error: 'Order not found.' });
      }

      if (order.status === status) {
        await order.populate('userId', 'name email');
        return res.json(order);
      }

      const allowedNext = VALID_TRANSITIONS[order.status] || [];
      if (!allowedNext.includes(status)) {
        return res.status(400).json({
          error: `Cannot change order status from ${order.status} to ${status}.`
        });
      }

      if (status === 'Cancelled') {
        for (const item of order.items) {
          if (item.productId) {
            await Product.findByIdAndUpdate(item.productId, {
              $inc: { stock: item.quantity }
            });
          }
        }
      }

      order.status = status;
      order.statusHistory.push({ status, at: new Date() });
      await order.save();

      await order.populate('userId', 'name email');
      res.json(order);
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
