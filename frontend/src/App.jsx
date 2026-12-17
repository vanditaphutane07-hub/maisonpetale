import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { ToastProvider } from './context/ToastContext';
import ErrorBoundary from './components/ErrorBoundary';
import Navbar from './components/Navbar';
import Login from './pages/auth/Login';
import SignUp from './pages/auth/SignUp';
import Products from './pages/features/Products';
import Cart from './pages/features/Cart';
import Checkout from './pages/features/Checkout';
import OrderConfirmation from './pages/features/OrderConfirmation';
import Orders from './pages/features/Orders';
import Profile from './pages/features/Profile';
import AdminPanel from './pages/features/AdminPanel';
import NotFound from './pages/NotFound';
import './App.css';

function AppRoutes() {
  const { token, role } = useAuth();

  return (
    <>
      {token && <Navbar />}

      <Routes>
        <Route
          path="/"
          element={token ? <Navigate to="/products" replace /> : <Navigate to="/login" replace />}
        />

        {/* Auth Routes */}
        <Route
          path="/login"
          element={!token ? <Login /> : <Navigate to="/products" replace />}
        />
        <Route
          path="/signup"
          element={!token ? <SignUp /> : <Navigate to="/products" replace />}
        />

        {/* Protected User Routes */}
        <Route
          path="/products"
          element={token ? <Products /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/cart"
          element={token ? <Cart /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/checkout"
          element={token ? <Checkout /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/orders/:id/confirmation"
          element={token ? <OrderConfirmation /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/orders"
          element={token ? <Orders /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/profile"
          element={token ? <Profile /> : <Navigate to="/login" replace />}
        />

        {/* Admin Route */}
        <Route
          path="/admin"
          element={
            token && role === 'admin' ? (
              <AdminPanel />
            ) : (
              <Navigate to={token ? '/products' : '/login'} replace />
            )
          }
        />

        {/* 404 Catch-all */}
        <Route path="*" element={<NotFound />} />
      </Routes>

      {token && (
        <footer className="boutique-footer">
          <div className="boutique-footer-inner">
            <div className="footer-brand">
              Maison <span>Pétale</span>
            </div>
            <div className="footer-notes">
              <span>Hand-Tied Botanicals</span>
              <span className="footer-dot" aria-hidden="true">&bull;</span>
              <span>Preserved Keepsakes</span>
              <span className="footer-dot" aria-hidden="true">&bull;</span>
              <span>Curated Floral Gifts</span>
            </div>
          </div>
        </footer>
      )}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <ToastProvider>
          <AuthProvider>
            <CartProvider>
              <AppRoutes />
            </CartProvider>
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
