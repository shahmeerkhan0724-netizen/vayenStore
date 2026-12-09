import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-jwt-secret-key-32-chars-min';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.ADMIN_URL = 'http://localhost:5174';

const { default: app } = await import('../app.js');
const { generateToken, createHashedToken, hashToken, getCookieOptions } = await import(
  '../utils/generateToken.js'
);
const { detectImageMimeFromBuffer } = await import(
  '../middleware/uploadMiddleware.js'
);
const { default: User } = await import('../models/User.js');
const { default: Category } = await import('../models/Category.js');
const { default: Product } = await import('../models/Product.js');
const { default: Order } = await import('../models/Order.js');

let server;
let baseUrl;

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

describe('Security Middleware, Routing & Error Handling', () => {
  it('GET /api/v1/health returns 200 with Helmet headers and hides x-powered-by', async () => {
    const res = await fetch(`${baseUrl}/api/v1/health`);
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.status, 'ok');
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('x-powered-by'), null);
  });

  it('returns 404 with standardized JSON format for unknown routes', async () => {
    const res = await fetch(`${baseUrl}/api/v1/does-not-exist`);
    const body = await res.json();

    assert.equal(res.status, 404);
    assert.equal(body.success, false);
    assert.match(body.message, /Route not found/);
    assert.deepEqual(body.errors, []);
  });

  it('allows configured CORS origins and blocks disallowed origins', async () => {
    const allowedRes = await fetch(`${baseUrl}/api/v1/health`, {
      headers: { Origin: 'http://localhost:5173' },
    });
    assert.equal(allowedRes.status, 200);
    assert.equal(
      allowedRes.headers.get('access-control-allow-origin'),
      'http://localhost:5173'
    );
    assert.equal(allowedRes.headers.get('access-control-allow-credentials'), 'true');

    const blockedRes = await fetch(`${baseUrl}/api/v1/health`, {
      headers: { Origin: 'https://malicious-site.example' },
    });
    const blockedBody = await blockedRes.json();
    assert.equal(blockedRes.status, 403);
    assert.equal(blockedBody.success, false);
  });

  it('rejects oversized JSON bodies above 100kb', async () => {
    const hugePayload = JSON.stringify({ name: 'a'.repeat(150 * 1024) });
    const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: hugePayload,
    });
    assert.equal(res.status, 413);
  });
});

describe('Input Validation & Mass Assignment Guards', () => {
  it('rejects customer registration when role is supplied or fields are invalid', async () => {
    const res = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'A',
        email: 'not-an-email',
        password: 'weak',
        role: 'superadmin',
      }),
    });
    const body = await res.json();

    assert.equal(res.status, 400);
    assert.equal(body.success, false);
    assert.equal(body.message, 'Validation failed');
    assert.ok(Array.isArray(body.errors) && body.errors.length >= 3);
    assert.ok(body.errors.some((e) => e.field === 'role'));
  });

  it('rejects invalid query sort parameter safely under Express 5 HPP & sanitization', async () => {
    const res = await fetch(
      `${baseUrl}/api/v1/products?sort=newest&sort=invalid_sort&search[$ne]=1`
    );
    const body = await res.json();

    assert.equal(res.status, 400);
    assert.equal(body.success, false);
    assert.ok(body.errors.some((e) => e.field === 'sort'));
  });
});

describe('Authentication, Role Authorization & Ownership Restrictions', () => {
  it('rejects unauthenticated requests to protected customer and admin endpoints with 401', async () => {
    const protectedEndpoints = [
      ['GET', '/api/v1/auth/me'],
      ['GET', '/api/v1/users/profile'],
      ['GET', '/api/v1/orders/my-orders'],
      ['GET', '/api/v1/admin/profile'],
      ['GET', '/api/v1/admin/dashboard'],
      ['POST', '/api/v1/categories'],
      ['POST', '/api/v1/products'],
      ['POST', '/api/v1/uploads/single'],
    ];

    for (const [method, path] of protectedEndpoints) {
      const res = await fetch(`${baseUrl}${path}`, { method });
      const body = await res.json();
      assert.equal(res.status, 401, `Expected 401 for ${method} ${path}`);
      assert.equal(body.success, false);
    }
  });

  it('prevents a customer token from accessing admin routes (403)', async () => {
    const customerId = new mongoose.Types.ObjectId();
    const customerToken = generateToken({ id: customerId.toString(), role: 'customer' });

    const originalFindById = User.findById;
    User.findById = async () => ({
      _id: customerId,
      role: 'customer',
      isActive: true,
      changedPasswordAfter: () => false,
    });

    try {
      const res = await fetch(`${baseUrl}/api/v1/admin/dashboard`, {
        headers: { Cookie: `adminToken=${customerToken}; token=${customerToken}` },
      });
      const body = await res.json();
      assert.equal(res.status, 403);
      assert.equal(body.success, false);
    } finally {
      User.findById = originalFindById;
    }
  });

  it('prevents regular admin from accessing superadmin-only routes (403)', async () => {
    const adminId = new mongoose.Types.ObjectId();
    const adminToken = generateToken({ id: adminId.toString(), role: 'admin' });

    const originalFindById = User.findById;
    User.findById = async () => ({
      _id: adminId,
      role: 'admin',
      isActive: true,
      changedPasswordAfter: () => false,
    });

    try {
      const res = await fetch(`${baseUrl}/api/v1/admin/admins`, {
        headers: { Cookie: `adminToken=${adminToken}` },
      });
      const body = await res.json();
      assert.equal(res.status, 403);
      assert.equal(body.success, false);
    } finally {
      User.findById = originalFindById;
    }
  });

  it('enforces customer ownership on individual order retrieval and cancellation', async () => {
    const customerA = new mongoose.Types.ObjectId();
    const customerB = new mongoose.Types.ObjectId();
    const orderId = new mongoose.Types.ObjectId();
    const tokenA = generateToken({ id: customerA.toString(), role: 'customer' });

    const originalUserFindById = User.findById;
    const originalOrderFindById = Order.findById;

    User.findById = async () => ({
      _id: customerA,
      role: 'customer',
      isActive: true,
      changedPasswordAfter: () => false,
    });
    Order.findById = async () => ({
      _id: orderId,
      user: customerB,
      status: 'Pending',
    });

    try {
      const viewRes = await fetch(`${baseUrl}/api/v1/orders/${orderId}`, {
        headers: { Cookie: `token=${tokenA}` },
      });
      assert.equal(viewRes.status, 403);

      const cancelRes = await fetch(`${baseUrl}/api/v1/orders/${orderId}/cancel`, {
        method: 'PATCH',
        headers: {
          Cookie: `token=${tokenA}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ reason: 'Changed mind' }),
      });
      assert.equal(cancelRes.status, 403);
    } finally {
      User.findById = originalUserFindById;
      Order.findById = originalOrderFindById;
    }
  });
});

describe('File Signature Validation & Crypto Utilities', () => {
  it('validates real image magic bytes and rejects spoofed files', () => {
    const pngBuf = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const jpegBuf = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1]);
    const webpBuf = Buffer.from('RIFF\x00\x00\x00\x00WEBP', 'binary');
    const spoofedHtml = Buffer.from('<html><script>alert(1)</script></html>');

    assert.equal(detectImageMimeFromBuffer(pngBuf), 'image/png');
    assert.equal(detectImageMimeFromBuffer(jpegBuf), 'image/jpeg');
    assert.equal(detectImageMimeFromBuffer(webpBuf), 'image/webp');
    assert.equal(detectImageMimeFromBuffer(spoofedHtml), null);
  });

  it('rejects spoofed image uploads on admin upload endpoint before Cloudinary', async () => {
    const adminId = new mongoose.Types.ObjectId();
    const adminToken = generateToken({ id: adminId.toString(), role: 'admin' });
    const originalFindById = User.findById;

    User.findById = async () => ({
      _id: adminId,
      role: 'admin',
      isActive: true,
      changedPasswordAfter: () => false,
    });

    try {
      const form = new FormData();
      const fakeJpg = new Blob(['<html>not an image</html>'], { type: 'image/jpeg' });
      form.append('image', fakeJpg, 'evil.jpg');

      const res = await fetch(`${baseUrl}/api/v1/uploads/single`, {
        method: 'POST',
        headers: { Cookie: `adminToken=${adminToken}` },
        body: form,
      });
      const body = await res.json();

      assert.equal(res.status, 400);
      assert.equal(body.success, false);
      assert.match(body.message, /not a valid JPEG, PNG, WebP, or GIF/);
    } finally {
      User.findById = originalFindById;
    }
  });

  it('hashes reset/verification tokens deterministically with SHA-256', () => {
    const { rawToken, hashedToken } = createHashedToken();
    assert.equal(rawToken.length, 64);
    assert.equal(hashToken(rawToken), hashedToken);
    assert.notEqual(rawToken, hashedToken);
  });
});

describe('Mongoose Schema Validation Rules', () => {
  it('enforces discountPrice < price and integer stock on Product model', async () => {
    const invalidProduct = new Product({
      name: 'Test Shoes',
      slug: 'test-shoes',
      sku: 'SHOE-001',
      description: 'Comfortable running shoes',
      price: 100,
      discountPrice: 120,
      stock: 5.5,
      category: new mongoose.Types.ObjectId(),
    });

    await assert.rejects(() => invalidProduct.validate(), (err) => {
      assert.ok(err.errors.discountPrice);
      assert.ok(err.errors.stock);
      return true;
    });
  });

  it('enforces required fields and valid enums on Category and Order models', async () => {
    const invalidCategory = new Category({ name: 'A' });
    await assert.rejects(() => invalidCategory.validate(), (catErr) => {
      assert.ok(catErr.errors.name);
      assert.ok(catErr.errors.slug);
      return true;
    });

    const invalidOrder = new Order({
      orderNumber: 'ORD-1',
      user: new mongoose.Types.ObjectId(),
      items: [],
      paymentMethod: 'CRYPTO',
      subtotal: 10,
      totalAmount: 10,
    });
    await assert.rejects(() => invalidOrder.validate(), (orderErr) => {
      assert.ok(orderErr.errors.items);
      assert.ok(orderErr.errors.paymentMethod);
      assert.ok(orderErr.errors.shippingAddress);
      return true;
    });
  });

  it('rejects customer cancellation when order is already Shipped', async () => {
    const customerId = new mongoose.Types.ObjectId();
    const orderId = new mongoose.Types.ObjectId();
    const token = generateToken({ id: customerId.toString(), role: 'customer' });

    const originalUserFindById = User.findById;
    const originalOrderFindById = Order.findById;

    User.findById = async () => ({
      _id: customerId,
      role: 'customer',
      isActive: true,
      changedPasswordAfter: () => false,
    });
    Order.findById = async () => ({
      _id: orderId,
      user: customerId,
      status: 'Shipped',
    });

    try {
      const res = await fetch(`${baseUrl}/api/v1/orders/${orderId}/cancel`, {
        method: 'PATCH',
        headers: {
          Cookie: `token=${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ reason: 'Too late' }),
      });
      const body = await res.json();
      assert.equal(res.status, 400);
      assert.equal(body.success, false);
      assert.match(body.message, /can no longer be cancelled/);
    } finally {
      User.findById = originalUserFindById;
      Order.findById = originalOrderFindById;
    }
  });
});

describe('CORS Preflight & CSRF Origin Defenses', () => {
  it('handles OPTIONS preflight for client (5173) and admin (5174) with Idempotency-Key', async () => {
    for (const origin of ['http://localhost:5173', 'http://localhost:5174']) {
      const res = await fetch(`${baseUrl}/api/v1/orders`, {
        method: 'OPTIONS',
        headers: {
          Origin: origin,
          'Access-Control-Request-Method': 'POST',
          'Access-Control-Request-Headers': 'Content-Type, Idempotency-Key',
        },
      });
      assert.equal(res.status, 204);
      assert.equal(res.headers.get('access-control-allow-origin'), origin);
      assert.equal(res.headers.get('access-control-allow-credentials'), 'true');
      assert.match(
        res.headers.get('access-control-allow-headers') || '',
        /Idempotency-Key/i
      );
    }
  });

  it('blocks state-changing requests with untrusted Referer even when Origin is absent', async () => {
    const res = await fetch(`${baseUrl}/api/v1/orders`, {
      method: 'POST',
      headers: {
        Referer: 'https://evil-attacker.example/csrf.html',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    });
    const body = await res.json();
    assert.equal(res.status, 403);
    assert.equal(body.success, false);
    assert.match(body.message, /CSRF/i);
  });

  it('blocks cookie-authenticated mutating requests missing Origin/Referer in production', async () => {
    const prevNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      const res = await fetch(`${baseUrl}/api/v1/orders`, {
        method: 'POST',
        headers: {
          Cookie: 'token=some-session-cookie',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      });
      const body = await res.json();
      assert.equal(res.status, 403);
      assert.equal(body.success, false);
      assert.match(body.message, /Origin or Referer/i);
    } finally {
      process.env.NODE_ENV = prevNodeEnv;
    }
  });

  it('blocks requests with Origin: null (e.g. sandboxed iframe)', async () => {
    const res = await fetch(`${baseUrl}/api/v1/orders`, {
      method: 'POST',
      headers: {
        Origin: 'null',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    });
    const body = await res.json();
    assert.equal(res.status, 403);
    assert.equal(body.success, false);
  });

  it('returns 503 on /api/v1/health when NODE_ENV=production and database is disconnected', async () => {
    const prevNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      const res = await fetch(`${baseUrl}/api/v1/health`);
      const body = await res.json();
      assert.equal(res.status, 503);
      assert.equal(body.success, false);
      assert.equal(body.data.status, 'degraded');
      assert.equal(body.data.database, 'disconnected');
    } finally {
      process.env.NODE_ENV = prevNodeEnv;
    }
  });

  it('configures cross-site HttpOnly Secure SameSite=None cookies in production without foreign domain', () => {
    const prevNodeEnv = process.env.NODE_ENV;
    const prevSameSite = process.env.COOKIE_SAME_SITE;
    const prevSecure = process.env.COOKIE_SECURE;
    const prevDomain = process.env.COOKIE_DOMAIN;

    process.env.NODE_ENV = 'production';
    delete process.env.COOKIE_SAME_SITE;
    delete process.env.COOKIE_SECURE;
    process.env.COOKIE_DOMAIN = '';

    try {
      const opts = getCookieOptions({ maxAge: 60000 });
      assert.equal(opts.httpOnly, true);
      assert.equal(opts.secure, true);
      assert.equal(opts.sameSite, 'none');
      assert.equal(opts.path, '/');
      assert.equal('domain' in opts, false);
    } finally {
      process.env.NODE_ENV = prevNodeEnv;
      if (prevSameSite !== undefined) process.env.COOKIE_SAME_SITE = prevSameSite;
      if (prevSecure !== undefined) process.env.COOKIE_SECURE = prevSecure;
      if (prevDomain !== undefined) process.env.COOKIE_DOMAIN = prevDomain;
      else delete process.env.COOKIE_DOMAIN;
    }
  });
});

describe('Rate Limiting Protection', () => {
  it('returns 429 Too Many Requests after exceeding authLimiter threshold', async () => {
    let lastRes;
    for (let i = 0; i < 16; i += 1) {
      lastRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'bad', password: '' }),
      });
    }

    const body = await lastRes.json();
    assert.equal(lastRes.status, 429);
    assert.equal(body.success, false);
    assert.match(body.message, /Too many authentication attempts/);
  });
});
