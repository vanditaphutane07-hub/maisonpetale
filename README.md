# ShopDark — Full-Stack MERN E-Commerce Application

A beginner-friendly, hardened full-stack E-Commerce web application built with **React 19 + Vite + React Router v7** on the frontend and **Node.js + Express + MongoDB (Mongoose)** on the backend.

## Tech Stack

- **Frontend:** React 19 (JSX), Vite, `react-router-dom` v7, Context API (`AuthContext`, `CartContext`, `ToastContext`), native `fetch()`, plain CSS
- **Backend:** Node.js, Express 5, Mongoose 9, JWT (`jsonwebtoken`), `bcryptjs`, `multer`, `express-validator`, `helmet`, `express-rate-limit`
- **Database:** MongoDB
- **Testing:** Jest, Supertest, `mongodb-memory-server`

## Folder Structure

```text
├── backend/
│   ├── middleware/        # auth.js (JWT + isAdmin), upload.js (Multer), validate.js
│   ├── models/            # User.js, Product.js, Cart.js, Order.js
│   ├── routes/            # auth.js, products.js, cart.js, orders.js, admin.js
│   ├── tests/             # api.test.js (Jest + Supertest integration tests)
│   ├── uploads/           # Uploaded avatars & product images
│   ├── .env.example
│   ├── seed.js            # Idempotent database seeder (--reset supported)
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/    # Navbar.jsx, ErrorBoundary.jsx
│   │   ├── context/       # AuthContext.jsx, CartContext.jsx, ToastContext.jsx
│   │   ├── pages/
│   │   │   ├── auth/      # Login.jsx, SignUp.jsx
│   │   │   └── features/  # Products.jsx, Cart.jsx, Checkout.jsx, OrderConfirmation.jsx, Orders.jsx, Profile.jsx, AdminPanel.jsx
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

### 4. Seed Sample Data
Creates an admin, a demo user, and 12 sample products across 4 categories (`Electronics`, `Clothing`, `Books`, `Home`):
```powershell
npm run seed
# To wipe existing data and re-seed:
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
| Admin | `admin@example.com` | `Admin@123` |
| Customer | `user@example.com` | `User@1234` |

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

- **Module 1 – User Authentication:** Registration with strength validation, login with JWT + bcrypt, normalized email uniqueness, rate limiting, logout clearing all state.
- **Module 2 – User Profile Management:** View profile, edit name/bio, upload avatar, change password with current-password verification, manage saved delivery addresses.
- **Module 3 – Product Management:** Responsive 4→3→2→1 product grid, debounced search, dynamic category filter, min/max price filter, price sort, pagination, product details modal (`Esc` to close), admin CRUD.
- **Module 4 – Shopping Cart:** Per-user MongoDB cart, add/update/remove with stock limits, deleted/out-of-stock flags, live navbar badge, subtotal/item count summary.
- **Module 5 – Order Processing:** Customer & saved-address checkout, server-side price & stock verification, order confirmation page (`/orders/:id/confirmation`), order history with status timeline, owner cancellation, admin order status workflow.

## Screenshots

- `[Placeholder: Products Catalog & Filters]`
- `[Placeholder: Shopping Cart & Checkout]`
- `[Placeholder: Order History & Status Timeline]`
- `[Placeholder: Admin Dashboard & Management]`
