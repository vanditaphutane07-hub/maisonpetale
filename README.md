# Maison Pétale — Floral Boutique & Botanical Gifts (MERN)

A full-stack E-Commerce web application for a luxury floral boutique and botanical gift studio, built with **React 19 + Vite + React Router v7** on the frontend and **Node.js + Express 5 + MongoDB (Mongoose 9)** on the backend.

## Design & Aesthetic

- **Editorial Floral Palette:** Warm ivory (`#faf6f2`, `#fffdfb`), blush pink (`#f3d5de`), dusty rose (`#c27d89`), sage green (`#7d937b`), and deep burgundy (`#6b2737`).
- **Typography:** `Cormorant Garamond` for serif editorial headings paired with `Plus Jakarta Sans` for UI clarity.
- **Interface Highlights:** Frosted ivory navigation bar with botanical crest, split-screen editorial authentication showcase, hero floral collage banner, clickable category pill bar, rounded `4:4.2` product cards with hover zoom and low-stock indicators, and a two-column product detail modal.

## Tech Stack

- **Frontend:** React 19 (JSX), Vite 8, `react-router-dom` v7, Context API (`AuthContext`, `CartContext`, `ToastContext`), native `fetch()`, plain CSS
- **Backend:** Node.js, Express 5, Mongoose 9, JWT (`jsonwebtoken`), `bcryptjs`, `multer`, `express-validator`, `helmet`, `express-rate-limit`
- **Database:** MongoDB
- **Testing & Quality:** Jest, Supertest, `mongodb-memory-server`, `oxlint`

## Folder Structure

```text
├── backend/
│   ├── middleware/        # auth.js (JWT + isAdmin), upload.js (Multer), validate.js
│   ├── models/            # User.js, Product.js, Cart.js, Order.js
│   ├── routes/            # auth.js, products.js, cart.js, orders.js, admin.js
│   ├── tests/             # api.test.js (Jest + Supertest integration tests)
│   ├── uploads/           # Product photography, floral SVGs & uploaded avatars
│   ├── .env.example
│   ├── seed.js            # Idempotent floral catalog seeder (--reset supported)
│   └── server.js
├── frontend/
│   ├── public/            # Hero collage floral imagery (hero-bouquet.jpg, hero-hatbox.jpg, hero-centerpiece.jpg)
│   ├── src/
│   │   ├── components/    # Navbar.jsx, FloralCrest.jsx, ErrorBoundary.jsx
│   │   ├── context/       # AuthContext.jsx, CartContext.jsx, ToastContext.jsx
│   │   ├── pages/
│   │   │   ├── auth/      # Login.jsx, SignUp.jsx
│   │   │   ├── features/  # Products.jsx, Cart.jsx, Checkout.jsx, OrderConfirmation.jsx, Orders.jsx, Profile.jsx, AdminPanel.jsx
│   │   │   └── NotFound.jsx
│   │   ├── utils/         # validators.js
│   │   ├── api.js         # Centralized fetch wrapper + token expiry handling
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── index.css
│   └── .env.example
└── package.json           # Root scripts (concurrently)
```

## Setup & Running Locally

### 1. Prerequisites
- Node.js v18+ and npm
- MongoDB running locally on `127.0.0.1:27017` (or a MongoDB Atlas URI)

### 2. Configure Environment Variables
Copy the example env files:
```powershell
copy backend\.env.example backend\.env
copy frontend\.env.example frontend\.env
```
Edit `backend/.env` and set a strong `JWT_SECRET`.

### 3. Install Dependencies
```powershell
npm install
npm --prefix backend install
npm --prefix frontend install
```

### 4. Seed Floral Catalog Data
Creates an admin, a demo customer, and **12 curated floral products** across **8 boutique categories** (`Fresh Bouquets`, `Custom Arrangements`, `Preserved Flowers`, `Dried Flowers`, `Floral Hampers`, `Gift Boxes`, `Vases`, `Wedding & Event`):
```powershell
npm run seed
# To wipe existing data and re-seed from scratch:
npm --prefix backend run seed -- --reset
```

### 5. Run Backend & Frontend
```powershell
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000`

### 6. Run Tests, Lint & Build
```powershell
npm test          # Backend Jest + Supertest suite
npm run lint      # Frontend oxlint
npm run build     # Frontend production build
```

## Demo Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| Admin (`Atelier Curator`) | `admin@example.com` | `Admin@123` |
| Customer (`Clara Laurent`) | `user@example.com` | `User@1234` |

## API Endpoints

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/register` | Public | Register a new user |
| `POST` | `/api/login` | Public | Authenticate & receive JWT |
| `GET` | `/api/profile` | User | Get current user profile |
| `PUT` | `/api/profile` | User | Update name and bio |
| `PUT` | `/api/profile/avatar` | User | Upload profile picture |
| `PUT` | `/api/change-password` | User | Change password |
| `GET/POST` | `/api/profile/addresses` | User | List or add saved delivery addresses |
| `PUT/DELETE` | `/api/profile/addresses/:id` | User | Update or delete a saved address |
| `PUT` | `/api/profile/addresses/:id/default` | User | Set default delivery address |
| `GET` | `/api/products` | Public | List products (`search`, `category`, `minPrice`, `maxPrice`, `sort`, `page`, `limit`) |
| `GET` | `/api/products/categories` | Public | List distinct product categories |
| `GET` | `/api/products/:id` | Public | Get product details |
| `POST/PUT/DELETE` | `/api/products(/:id)` | Admin | Create, update, or delete products |
| `GET/POST` | `/api/cart` | User | Get cart (with subtotal/flags) or add item |
| `PUT/DELETE` | `/api/cart/:productId` | User | Update quantity or remove cart item |
| `POST` | `/api/orders` | User | Place order (atomic stock check & decrement, clears cart) |
| `GET` | `/api/orders` | User | Get logged-in user's orders |
| `GET` | `/api/orders/:id` | Owner/Admin | Get single order details |
| `PUT` | `/api/orders/:id/cancel` | Owner | Cancel `Placed`/`Processing` order & restore stock |
| `GET` | `/api/orders/all` | Admin | List all customer orders |
| `PUT` | `/api/orders/:id/status` | Admin | Update order status (enforces valid transitions) |
| `GET` | `/api/admin/stats` | Admin | Get users, products, orders, and active revenue totals |
| `GET` | `/api/admin/users` | Admin | List all users |
| `PUT` | `/api/admin/users/:id/role` | Admin | Update user role (prevents self-demotion) |

## Feature Checklist (5 Modules)

- **Module 1 – User Authentication:** Split-screen editorial login/signup, password strength indicator, JWT + bcrypt authentication, normalized email uniqueness, rate limiting, and clean logout state clearing.
- **Module 2 – User Profile Management:** View profile, edit name/bio, upload avatar, change password with current-password verification, and manage saved delivery addresses.
- **Module 3 – Floral Boutique Catalog:** Editorial hero collage, quick category pill bar, responsive 4→3→2→1 product grid, debounced search, min/max price filter, price sort, pagination, two-column product details modal (`Esc` to close), and admin CRUD.
- **Module 4 – Bouquet Bag (Shopping Cart):** Per-user MongoDB cart, add/update/remove with stock limits, unavailable/out-of-stock guards, live navbar badge, and subtotal/item count summary.
- **Module 5 – Order Processing:** Customer & saved-address checkout, server-side price & atomic stock verification, order confirmation page (`/orders/:id/confirmation`), order history with status timeline, owner cancellation, and admin order status workflow.
