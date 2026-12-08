# E-Commerce Backend API Documentation

Base URL: `http://localhost:5000/api/v1`

---

## 1. Setup & Environment

1. Copy `server/.env.example` to `server/.env` and provide real credentials:
   - `MONGO_URI` — MongoDB Atlas connection string
   - `JWT_SECRET` — strong random secret (at least 32 characters)
   - `CLIENT_URL` — customer React/Vite origin (e.g., `http://localhost:5173`)
   - `ADMIN_URL` — admin React/Vite origin (e.g., `http://localhost:5174`)
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
2. Seed the initial superadmin (one-time CLI command):
   - Set `SUPERADMIN_NAME`, `SUPERADMIN_EMAIL`, and `SUPERADMIN_PASSWORD` (min 10 chars with letter + number) in `.env`
   - Run from `server/`:
     ```bash
     node scripts/seedSuperAdmin.js
     ```
   - Clear `SUPERADMIN_PASSWORD` from `.env` after seeding.
3. Start the server:
   ```bash
   npm run dev   # development (nodemon)
   npm start     # production
   ```

---

## 2. Authentication & Response Conventions

### Cookies & Headers
- **Customer auth** uses an `HttpOnly` cookie named `token` (or `Authorization: Bearer <jwt>`).
- **Admin auth** uses a separate `HttpOnly` cookie named `adminToken` (or `Authorization: Bearer <jwt>`) so customer and admin sessions do not collide on `localhost`.
- Browser clients should send requests with `credentials: 'include'` (Axios `withCredentials: true`).

### Standard Success Response
```json
{
  "success": true,
  "message": "Operation succeeded",
  "data": {},
  "meta": {
    "page": 1,
    "limit": 12,
    "total": 45,
    "totalPages": 4
  }
}
```
(`meta` is included on paginated endpoints.)

### Standard Error Response
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "email",
      "message": "Please provide a valid email address"
    }
  ]
}
```

---

## 3. API Endpoints Reference

### Health Check
| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Root server & DB connection status |
| `GET` | `/api/v1/health` | Public | Versioned health check |

### Customer Authentication (`/api/v1/auth`)
| Method | Path | Auth | Rate Limit | Description |
| --- | --- | --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Public | `authLimiter` | Register customer (`role` forced to `customer`) |
| `POST` | `/api/v1/auth/login` | Public | `authLimiter` | Customer login; sets `token` HttpOnly cookie |
| `POST` | `/api/v1/auth/logout` | Public | `globalLimiter` | Clears `token` cookie |
| `GET` | `/api/v1/auth/me` | Customer | `globalLimiter` | Get current authenticated customer |
| `GET` | `/api/v1/auth/verify-email/:token` | Public | `authLimiter` | Verify email via hashed one-time token |
| `POST` | `/api/v1/auth/verify-email/:token` | Public | `authLimiter` | Verify email via POST |
| `POST` | `/api/v1/auth/resend-verification` | Customer | `authLimiter` | Generate new email verification token |
| `POST` | `/api/v1/auth/forgot-password` | Public | `authLimiter` | Issue password reset token (neutral response) |
| `POST` | `/api/v1/auth/reset-password/:token` | Public | `authLimiter` | Reset password with valid token |

### Customer Profile (`/api/v1/users`)
| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/users/profile` | Customer | Get customer profile |
| `PATCH` | `/api/v1/users/profile` | Customer | Update `name`, `phone`, `addresses` only |
| `PATCH` | `/api/v1/users/change-password` | Customer | Verify current password, update hash, refresh cookie |

### Admin Authentication & Staff (`/api/v1/admin`)
| Method | Path | Auth / Role | Description |
| --- | --- | --- | --- |
| `POST` | `/api/v1/admin/login` | Public (`adminAuthLimiter`) | Admin/superadmin login; sets `adminToken` cookie |
| `POST` | `/api/v1/admin/logout` | Public | Clears `adminToken` cookie |
| `GET` | `/api/v1/admin/profile` | Admin / Superadmin | Get authenticated admin profile |
| `GET` | `/api/v1/admin/admins` | Superadmin | List all admin & superadmin accounts |
| `POST` | `/api/v1/admin/admins` | Superadmin | Create an `admin` account |
| `PATCH` | `/api/v1/admin/admins/:id/status` | Superadmin | Activate/deactivate an `admin` account |
| `GET` | `/api/v1/admin/customers` | Admin / Superadmin | Paginated customer list (`?search=`) |
| `PATCH` | `/api/v1/admin/customers/:id/status` | Admin / Superadmin | Activate/deactivate customer account |

### Categories (`/api/v1/categories`)
| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/categories` | Public | List all active categories |
| `GET` | `/api/v1/categories/:slug` | Public | Get active category by slug |
| `GET` | `/api/v1/categories/:slug/products` | Public | Paginated published products in category |
| `GET` | `/api/v1/categories/admin/all` | Admin | List all categories (`?isActive=&search=&page=&limit=`) |
| `GET` | `/api/v1/categories/admin/:id` | Admin | Get category by ID |
| `POST` | `/api/v1/categories` | Admin | Create category (JSON or `multipart/form-data` with `image`) |
| `PATCH` | `/api/v1/categories/:id` | Admin | Update category & replace/remove image |
| `PATCH` | `/api/v1/categories/:id/status` | Admin | Toggle `isActive` boolean |
| `DELETE` | `/api/v1/categories/:id` | Admin | Delete category (blocked with `409` if products exist) |

### Products (`/api/v1/products`)
| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/products` | Public | List published products (`?search=&category=&minPrice=&maxPrice=&sort=newest\|price_asc\|price_desc\|popularity&featured=&inStock=&page=&limit=`) |
| `GET` | `/api/v1/products/featured` | Public | Get featured published products |
| `GET` | `/api/v1/products/:idOrSlug` | Public | Get published product details by ID or slug |
| `GET` | `/api/v1/products/:idOrSlug/related` | Public | Get related published products in same category |
| `GET` | `/api/v1/products/admin/all` | Admin | List all products (`?category=&isPublished=&isAvailable=&lowStock=true&search=&page=&limit=`) |
| `GET` | `/api/v1/products/admin/:id` | Admin | Get product details by ID (including drafts) |
| `POST` | `/api/v1/products` | Admin | Create product (JSON or `multipart/form-data` with up to 8 `images`) |
| `PATCH` | `/api/v1/products/:id` | Admin | Update product, add images, or remove via `removeImageIds` |
| `PATCH` | `/api/v1/products/:id/publish` | Admin | Toggle `isPublished` / `isAvailable` |
| `DELETE` | `/api/v1/products/:id/images` | Admin | Remove specific images (`{ publicId }` or `{ publicIds }`) |
| `DELETE` | `/api/v1/products/:id` | Admin | Delete product and purge all its Cloudinary images |

### Cloudinary Uploads (`/api/v1/uploads`)
| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/v1/uploads/single?folder=products\|categories\|avatars\|general` | Admin | Upload 1 image (`image` field, max 5 MB, JPEG/PNG/WebP/GIF magic bytes verified) |
| `POST` | `/api/v1/uploads/multiple?folder=...` | Admin | Upload up to 8 images (`images` field) |
| `DELETE` | `/api/v1/uploads` | Admin | Delete asset by `publicId` (in JSON body or `?publicId=`) |

### Orders (`/api/v1/orders`)
| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/v1/orders` | Customer | Place order (`COD` or `ONLINE`); prices/totals computed from MongoDB; atomic stock decrement |
| `GET` | `/api/v1/orders/my-orders` | Customer | List logged-in customer's orders (`?status=&page=&limit=`) |
| `GET` | `/api/v1/orders/:id` | Customer | Get single order (ownership enforced) |
| `PATCH` | `/api/v1/orders/:id/cancel` | Customer | Cancel `Pending`/`Confirmed` order and restore stock |
| `GET` | `/api/v1/orders/admin/all` | Admin | List/search/filter all orders (`?status=&paymentStatus=&paymentMethod=&search=&startDate=&endDate=`) |
| `GET` | `/api/v1/orders/admin/:id` | Admin | View any order with customer info & status history |
| `PATCH` | `/api/v1/orders/admin/:id/status` | Admin | Update order status (`Pending` -> `Confirmed` -> `Processing` -> `Shipped` -> `Delivered` / `Cancelled`) |
| `PATCH` | `/api/v1/orders/admin/:id/payment` | Admin | Update `paymentStatus` (`Pending`, `Paid`, `Failed`, `Refunded`) & gateway metadata |

### Admin Dashboard (`/api/v1/admin/dashboard`)
| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/admin/dashboard` | Admin | Summary counts, revenue, status breakdown, recent orders, best sellers, 12-month sales, low-stock items |
| `GET` | `/api/v1/admin/dashboard/sales-monthly` | Admin | Monthly revenue & order count (`?months=12`) |
| `GET` | `/api/v1/admin/dashboard/low-stock` | Admin | Low-stock products (`?threshold=`) |
| `GET` | `/api/v1/admin/dashboard/best-sellers` | Admin | Top-selling products (`?limit=10`) |

---

## 4. Postman Example Requests

> Note: Enable Postman's **Cookie Jar** so `Set-Cookie` headers (`token` / `adminToken`) are automatically attached to subsequent requests.

### 1) Customer Register
- **POST** `{{baseUrl}}/auth/register`
- **Headers**: `Content-Type: application/json`
- **Body (raw JSON)**:
```json
{
  "name": "Amina Khan",
  "email": "amina@example.com",
  "password": "Password123",
  "phone": "+923001234567"
}
```

### 2) Customer Login
- **POST** `{{baseUrl}}/auth/login`
- **Headers**: `Content-Type: application/json`
- **Body (raw JSON)**:
```json
{
  "email": "amina@example.com",
  "password": "Password123"
}
```

### 3) Admin Login
- **POST** `{{baseUrl}}/admin/login`
- **Headers**: `Content-Type: application/json`
- **Body (raw JSON)**:
```json
{
  "email": "superadmin@example.com",
  "password": "YourSuperAdminPassword123"
}
```

### 4) Create Category (Multipart with Image)
- **POST** `{{baseUrl}}/categories`
- **Auth**: `adminToken` cookie from Admin Login
- **Body (`form-data`)**:
  - `name` (Text): `Running Shoes`
  - `description` (Text): `Performance footwear for road and trail running`
  - `isActive` (Text): `true`
  - `image` (File): select a `.jpg` or `.png` image

### 5) Create Product (Multipart with Multiple Images)
- **POST** `{{baseUrl}}/products`
- **Auth**: `adminToken` cookie
- **Body (`form-data`)**:
  - `name` (Text): `AeroGlide Runner Pro`
  - `sku` (Text): `AERO-RUN-001`
  - `description` (Text): `Lightweight breathable running shoe with responsive cushioning.`
  - `price` (Text): `120`
  - `discountPrice` (Text): `95`
  - `stock` (Text): `25`
  - `category` (Text): `<categoryObjectId>`
  - `specifications` (Text): `[{"key":"Weight","value":"240g"},{"key":"Upper","value":"Engineered Mesh"}]`
  - `variations` (Text): `{"sizes":["40","41","42","43"],"colors":["Black","Blue"]}`
  - `isFeatured` (Text): `true`
  - `images` (File): select up to 8 image files

### 6) Create Customer Order
- **POST** `{{baseUrl}}/orders`
- **Auth**: `token` cookie from Customer Login
- **Headers**: `Content-Type: application/json`, `Idempotency-Key: order-req-20261129-001`
- **Body (raw JSON)**:
```json
{
  "items": [
    {
      "productId": "<productObjectId>",
      "quantity": 2,
      "selectedSize": "42",
      "selectedColor": "Black"
    }
  ],
  "shippingAddress": {
    "fullName": "Amina Khan",
    "phone": "+923001234567",
    "street": "House 14, Street 7, Gulberg",
    "city": "Lahore",
    "state": "Punjab",
    "postalCode": "54660",
    "country": "Pakistan"
  },
  "paymentMethod": "COD",
  "customerNotes": "Call upon arrival"
}
```

### 7) Admin Dashboard Overview
- **GET** `{{baseUrl}}/admin/dashboard`
- **Auth**: `adminToken` cookie

---

## 5. Remaining Security Considerations & Limitations

No web application can be claimed to be completely secure. Keep the following operational boundaries in mind before production deployment:

1. **Email Delivery Service Not Connected**: `forgotPassword` and `registerCustomer` generate cryptographic SHA-256 hashed tokens in MongoDB. In `NODE_ENV !== 'production'`, raw tokens are returned in the response for local testing; in production they are omitted and must be wired to a real transactional email provider (e.g., Nodemailer/SES/Resend/Postmark).
2. **In-Memory Rate Limiting**: `express-rate-limit` currently uses the default in-memory store, which resets on server restart and does not share counters across multiple Node instances. For multi-instance horizontal scaling, attach a Redis store (`rate-limit-redis`).
3. **Online Payment Gateway Placeholder**: `paymentMethod: 'ONLINE'` creates an order with `paymentStatus: 'Pending'` and `paymentInfo.gateway: 'pending_integration'`. Before enabling live card payments, integrate a provider (e.g., Stripe/PayFast/JazzCash) with server-side webhook signature verification (`rawBody` HMAC check) before transitioning `paymentStatus` to `'Paid'`.
4. **CSRF on Cookie Auth**: Authentication cookies use `HttpOnly` and `SameSite` (`lax` in dev; configurable `none` + `Secure` in cross-site production). If `client/` and `admin/` are hosted on different top-level domains requiring `SameSite=None`, consider adding explicit double-submit CSRF tokens or custom header checks on state-changing requests.
5. **Malware Scanning on Uploads**: Uploaded images are strictly capped (5 MB), filtered by MIME type, and verified via binary magic bytes (blocking spoofed HTML/executables and SVG XSS), but deep image re-encoding or antivirus scanning (e.g., ClamAV / Cloudinary moderation add-ons) is not included.
6. **Production Environment Secrets**: Never deploy with empty or weak `JWT_SECRET`, `COOKIE_SECURE=false`, or leftover `SUPERADMIN_PASSWORD` values in `.env`.
