const express = require('express');
const { body, param } = require('express-validator');
const Product = require('../models/Product');
const { authenticateToken, isAdmin } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { handleValidationErrors } = require('../middleware/validate');

const router = express.Router();

const productValidation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Product name must be between 2 and 100 characters.'),
  body('description')
    .trim()
    .isLength({ min: 5, max: 2000 })
    .withMessage('Description must be between 5 and 2000 characters.'),
  body('price')
    .isFloat({ min: 0 })
    .withMessage('Price must be a valid non-negative number.'),
  body('category')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Category must be between 2 and 50 characters.'),
  body('stock')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Stock must be a non-negative integer.'),
  handleValidationErrors
];

// GET /api/products/categories - Return distinct product categories
router.get('/categories', async (req, res, next) => {
  try {
    const categories = await Product.distinct('category');
    categories.sort((a, b) => a.localeCompare(b));
    res.json(categories);
  } catch (error) {
    next(error);
  }
});

// GET /api/products - List products with search, category, price range, sort, and pagination
router.get('/', async (req, res, next) => {
  try {
    const { search, category, sort, minPrice, maxPrice } = req.query;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));

    const filter = {};

    if (search && search.trim()) {
      filter.name = { $regex: search.trim(), $options: 'i' };
    }

    if (category && category !== 'All') {
      filter.category = category;
    }

    if (minPrice !== undefined && minPrice !== '' || maxPrice !== undefined && maxPrice !== '') {
      filter.price = {};
      if (minPrice !== undefined && minPrice !== '' && !Number.isNaN(Number(minPrice))) {
        filter.price.$gte = Number(minPrice);
      }
      if (maxPrice !== undefined && maxPrice !== '' && !Number.isNaN(Number(maxPrice))) {
        filter.price.$lte = Number(maxPrice);
      }
      if (Object.keys(filter.price).length === 0) {
        delete filter.price;
      }
    }

    let sortOption = { createdAt: -1 };
    if (sort === 'price_asc') {
      sortOption = { price: 1 };
    } else if (sort === 'price_desc') {
      sortOption = { price: -1 };
    }

    const total = await Product.countDocuments(filter);
    const pages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, pages);

    const products = await Product.find(filter)
      .sort(sortOption)
      .skip((safePage - 1) * limit)
      .limit(limit);

    res.json({
      products,
      total,
      page: safePage,
      pages
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/products/:id - Get single product details
router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid product ID.'), handleValidationErrors],
  async (req, res, next) => {
    try {
      const product = await Product.findById(req.params.id);
      if (!product) {
        return res.status(404).json({ error: 'Product not found.' });
      }
      res.json(product);
    } catch (error) {
      next(error);
    }
  }
);

// POST /api/products - Create a new product (Admin only)
router.post(
  '/',
  authenticateToken,
  isAdmin,
  upload.single('image'),
  productValidation,
  async (req, res, next) => {
    try {
      const { name, description, price, category, stock } = req.body;
      const imagePath = req.file ? `/uploads/${req.file.filename}` : (req.body.image || '');

      const product = new Product({
        name: name.trim(),
        description: description.trim(),
        price: Number(price),
        category: category.trim(),
        stock: stock !== undefined ? Number(stock) : 0,
        image: imagePath
      });

      await product.save();
      res.status(201).json(product);
    } catch (error) {
      next(error);
    }
  }
);

// PUT /api/products/:id - Update an existing product (Admin only)
router.put(
  '/:id',
  authenticateToken,
  isAdmin,
  upload.single('image'),
  [
    param('id').isMongoId().withMessage('Invalid product ID.'),
    ...productValidation
  ],
  async (req, res, next) => {
    try {
      const { name, description, price, category, stock } = req.body;
      const product = await Product.findById(req.params.id);

      if (!product) {
        return res.status(404).json({ error: 'Product not found.' });
      }

      product.name = name.trim();
      product.description = description.trim();
      product.price = Number(price);
      product.category = category.trim();
      if (stock !== undefined) product.stock = Number(stock);
      if (req.file) {
        product.image = `/uploads/${req.file.filename}`;
      }

      await product.save();
      res.json(product);
    } catch (error) {
      next(error);
    }
  }
);

// DELETE /api/products/:id - Delete a product (Admin only)
router.delete(
  '/:id',
  authenticateToken,
  isAdmin,
  [param('id').isMongoId().withMessage('Invalid product ID.'), handleValidationErrors],
  async (req, res, next) => {
    try {
      const deleted = await Product.findByIdAndDelete(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: 'Product not found.' });
      }
      res.json({ message: 'Product deleted successfully.' });
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
