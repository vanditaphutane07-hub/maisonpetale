const express = require('express');
const { body, param } = require('express-validator');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const { authenticateToken } = require('../middleware/auth');
const { handleValidationErrors } = require('../middleware/validate');

const router = express.Router();

// Helper to fetch cart with computed subtotal, itemCount, and stock/deletion flags
async function formatCartResponse(userId) {
  let cart = await Cart.findOne({ userId }).populate('items.productId');
  if (!cart) {
    cart = new Cart({ userId, items: [] });
    await cart.save();
  }

  let subtotal = 0;
  let itemCount = 0;
  let hasInvalidItems = false;

  const formattedItems = cart.items.map((item) => {
    const product = item.productId;
    const deleted = !product;
    const availableStock = product ? product.stock : 0;
    const exceedsStock = product ? item.quantity > product.stock : false;

    if (deleted || exceedsStock) {
      hasInvalidItems = true;
    }

    if (product) {
      subtotal += product.price * item.quantity;
      itemCount += item.quantity;
    }

    return {
      _id: item._id,
      productId: product,
      quantity: item.quantity,
      deleted,
      exceedsStock,
      availableStock
    };
  });

  return {
    _id: cart._id,
    userId: cart.userId,
    items: formattedItems,
    subtotal: Number(subtotal.toFixed(2)),
    itemCount,
    hasInvalidItems
  };
}

// GET /api/cart - Get current user's cart
router.get('/', authenticateToken, async (req, res, next) => {
  try {
    const cartData = await formatCartResponse(req.user.userId);
    res.json(cartData);
  } catch (error) {
    next(error);
  }
});

// POST /api/cart - Add product to cart (or increment quantity)
router.post(
  '/',
  authenticateToken,
  [
    body('productId').isMongoId().withMessage('Valid product ID is required.'),
    body('quantity')
      .optional()
      .isInt({ min: 1, max: 99 })
      .withMessage('Quantity must be between 1 and 99.'),
    handleValidationErrors
  ],
  async (req, res, next) => {
    try {
      const { productId, quantity = 1 } = req.body;
      const qty = Number(quantity);

      const product = await Product.findById(productId);
      if (!product) {
        return res.status(404).json({ error: 'Product not found.' });
      }
      if (product.stock < 1) {
        return res.status(400).json({ error: 'Product is out of stock.' });
      }

      let cart = await Cart.findOne({ userId: req.user.userId });
      if (!cart) {
        cart = new Cart({ userId: req.user.userId, items: [] });
      }

      const existingItem = cart.items.find(
        (item) => item.productId && item.productId.toString() === productId
      );

      if (existingItem) {
        existingItem.quantity = Math.min(existingItem.quantity + qty, product.stock);
      } else {
        cart.items.push({ productId, quantity: Math.min(qty, product.stock) });
      }

      await cart.save();
      const cartData = await formatCartResponse(req.user.userId);
      res.json(cartData);
    } catch (error) {
      next(error);
    }
  }
);

// PUT /api/cart/:productId - Update item quantity in cart
router.put(
  '/:productId',
  authenticateToken,
  [
    param('productId').isMongoId().withMessage('Valid product ID is required.'),
    body('quantity')
      .isInt({ min: 0, max: 99 })
      .withMessage('Quantity must be between 0 and 99.'),
    handleValidationErrors
  ],
  async (req, res, next) => {
    try {
      const qty = Number(req.body.quantity);

      const cart = await Cart.findOne({ userId: req.user.userId });
      if (!cart) {
        return res.status(404).json({ error: 'Cart not found.' });
      }

      if (qty <= 0) {
        cart.items = cart.items.filter(
          (item) => item.productId && item.productId.toString() !== req.params.productId
        );
      } else {
        const item = cart.items.find(
          (i) => i.productId && i.productId.toString() === req.params.productId
        );
        if (!item) {
          return res.status(404).json({ error: 'Item not found in cart.' });
        }
        const product = await Product.findById(req.params.productId);
        const maxStock = product ? product.stock : qty;
        item.quantity = Math.min(qty, Math.max(1, maxStock));
      }

      await cart.save();
      const cartData = await formatCartResponse(req.user.userId);
      res.json(cartData);
    } catch (error) {
      next(error);
    }
  }
);

// DELETE /api/cart/:productId - Remove an item from cart
router.delete(
  '/:productId',
  authenticateToken,
  [
    param('productId').isMongoId().withMessage('Valid product ID is required.'),
    handleValidationErrors
  ],
  async (req, res, next) => {
    try {
      const cart = await Cart.findOne({ userId: req.user.userId });
      if (!cart) {
        return res.status(404).json({ error: 'Cart not found.' });
      }

      cart.items = cart.items.filter(
        (item) => item.productId && item.productId.toString() !== req.params.productId
      );
      await cart.save();

      const cartData = await formatCartResponse(req.user.userId);
      res.json(cartData);
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
