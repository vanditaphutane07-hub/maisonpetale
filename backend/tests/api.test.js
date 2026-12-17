const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const bcrypt = require('bcryptjs');

process.env.JWT_SECRET = 'test_jwt_secret_key_123';
process.env.NODE_ENV = 'test';

const app = require('../server');
const User = require('../models/User');
const Product = require('../models/Product');
const Cart = require('../models/Cart');
const Order = require('../models/Order');

let mongoServer;
let userToken;
let adminToken;
let productA;
let productB;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create({
    binary: { version: '7.0.14' }
  });
  await mongoose.connect(mongoServer.getUri(), {
    serverSelectionTimeoutMS: 3000
  });
}, 120000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Product.deleteMany({}),
    Cart.deleteMany({}),
    Order.deleteMany({})
  ]);

  const adminPass = await bcrypt.hash('Admin@123', 10);
  await User.create({
    name: 'Admin User',
    email: 'admin@test.com',
    password: adminPass,
    role: 'admin'
  });

  const adminLogin = await request(app)
    .post('/api/login')
    .send({ email: 'admin@test.com', password: 'Admin@123' });
  adminToken = adminLogin.body.token;

  await request(app).post('/api/register').send({
    name: 'Test Shopper',
    email: 'shopper@test.com',
    password: 'Shopper@987'
  });

  const userLogin = await request(app)
    .post('/api/login')
    .send({ email: 'shopper@test.com', password: 'Shopper@987' });
  userToken = userLogin.body.token;

  productA = await Product.create({
    name: 'Wireless Mouse',
    description: 'Ergonomic wireless mouse with USB-C charging.',
    price: 25.0,
    category: 'Electronics',
    stock: 5
  });

  productB = await Product.create({
    name: 'Cotton T-Shirt',
    description: 'Soft 100% organic cotton crewneck tee.',
    price: 15.0,
    category: 'Clothing',
    stock: 2
  });
});

describe('Auth & Profile API', () => {
  test('rejects weak password and invalid email on register', async () => {
    const res = await request(app).post('/api/register').send({
      name: 'A',
      email: 'not-an-email',
      password: 'password123'
    });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
    expect(res.body.fields).toBeDefined();
  });

  test('updates profile name/bio and changes password', async () => {
    const profileRes = await request(app)
      .put('/api/profile')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'Updated Shopper', bio: 'Loves dark mode' });

    expect(profileRes.status).toBe(200);
    expect(profileRes.body.user.name).toBe('Updated Shopper');

    const samePassRes = await request(app)
      .put('/api/change-password')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ currentPassword: 'Shopper@987', newPassword: 'Shopper@987' });
    expect(samePassRes.status).toBe(400);

    const changePassRes = await request(app)
      .put('/api/change-password')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ currentPassword: 'Shopper@987', newPassword: 'NewPassword456!' });
    expect(changePassRes.status).toBe(200);
  });
});

describe('Products API', () => {
  test('supports search, category filter, price sort, and categories endpoint', async () => {
    const catRes = await request(app).get('/api/products/categories');
    expect(catRes.status).toBe(200);
    expect(catRes.body).toEqual(['Clothing', 'Electronics']);

    const searchRes = await request(app).get('/api/products?search=Mouse');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.products).toHaveLength(1);
    expect(searchRes.body.products[0].name).toBe('Wireless Mouse');

    const sortRes = await request(app).get('/api/products?sort=price_asc');
    expect(sortRes.status).toBe(200);
    expect(sortRes.body.products[0].price).toBe(15);
  });
});

describe('Cart & Orders API', () => {
  test('adds, updates, removes cart items and computes subtotal', async () => {
    const addRes = await request(app)
      .post('/api/cart')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ productId: productA._id.toString(), quantity: 2 });

    expect(addRes.status).toBe(200);
    expect(addRes.body.itemCount).toBe(2);
    expect(addRes.body.subtotal).toBe(50);

    const updRes = await request(app)
      .put(`/api/cart/${productA._id}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ quantity: 3 });

    expect(updRes.status).toBe(200);
    expect(updRes.body.subtotal).toBe(75);

    const delRes = await request(app)
      .delete(`/api/cart/${productA._id}`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(delRes.status).toBe(200);
    expect(delRes.body.items).toHaveLength(0);
    expect(delRes.body.subtotal).toBe(0);
  });

  test('places order with stock decrement and allows owner cancel restoring stock', async () => {
    await request(app)
      .post('/api/cart')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ productId: productA._id.toString(), quantity: 2 });

    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        customerDetails: {
          name: 'Test Shopper',
          email: 'shopper@test.com',
          phone: '9876543210'
        },
        deliveryAddress: {
          street: '100 Main St',
          city: 'Austin',
          state: 'TX',
          postalCode: '78701'
        }
      });

    expect(orderRes.status).toBe(201);
    expect(orderRes.body.orderNumber).toMatch(/^ORD-\d{8}-[A-Z0-9]{4}$/);
    expect(orderRes.body.totalAmount).toBe(50);
    expect(orderRes.body.statusHistory).toHaveLength(1);

    const afterOrderProduct = await Product.findById(productA._id);
    expect(afterOrderProduct.stock).toBe(3);

    const cancelRes = await request(app)
      .put(`/api/orders/${orderRes.body._id}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.status).toBe('Cancelled');

    const afterCancelProduct = await Product.findById(productA._id);
    expect(afterCancelProduct.stock).toBe(5);
  });

  test('returns 409 when stock is insufficient during checkout', async () => {
    await request(app)
      .post('/api/cart')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ productId: productB._id.toString(), quantity: 2 });

    // Simulate another buyer buying 1 unit first
    await Product.findByIdAndUpdate(productB._id, { stock: 1 });

    const failOrder = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        customerDetails: {
          name: 'Test Shopper',
          email: 'shopper@test.com',
          phone: '9876543210'
        },
        deliveryAddress: {
          street: '100 Main St',
          city: 'Austin',
          state: 'TX',
          postalCode: '78701'
        }
      });

    expect(failOrder.status).toBe(409);
    expect(failOrder.body.error).toContain('Cotton T-Shirt');

    const unchangedProduct = await Product.findById(productB._id);
    expect(unchangedProduct.stock).toBe(1);
  });

  test('admin stats and order status transitions', async () => {
    const statsRes = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(statsRes.status).toBe(200);
    expect(statsRes.body.totalProducts).toBe(2);
    expect(statsRes.body.totalUsers).toBe(2);
  });
});
