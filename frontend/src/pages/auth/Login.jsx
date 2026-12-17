import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiFetch } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { validateEmail } from '../../utils/validators';
import FloralCrest from '../../components/FloralCrest';

export default function Login() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const validate = () => {
    const errors = {};
    const emailErr = validateEmail(email);
    if (emailErr) errors.email = emailErr;
    if (!password) errors.password = 'Password is required.';
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!validate()) return;

    setIsLoading(true);
    try {
      const data = await apiFetch('/api/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
        skipAuthRedirect: true
      });
      login(data);
      showToast('Welcome back to Maison Pétale!', 'success');
      navigate('/products', { replace: true });
    } catch (err) {
      if (err.fields && Object.keys(err.fields).length > 0) {
        setFieldErrors(err.fields);
      }
      setFormError(err.message || 'Login failed.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-split">
        <aside className="auth-showcase" aria-hidden="true">
          <div className="auth-showcase-brand">
            <FloralCrest />
            Maison <span>Pétale</span>
          </div>

          <div className="auth-showcase-photo-wrap">
            <img
              src="/hero-bouquet.jpg"
              alt="Blush peony and garden rose bouquet"
              className="auth-showcase-photo"
            />
          </div>

          <div className="auth-showcase-copy">
            <h1>
              Seasonal blooms, wrapped in <em>poetry</em>.
            </h1>
            <p>
              Step inside our floral atelier for hand-tied garden bouquets, preserved keepsake roses,
              and bespoke hampers crafted with romantic warmth.
            </p>
          </div>

          <div className="auth-atelier-notes">
            <span className="atelier-pill">Fresh Cut Stems</span>
            <span className="atelier-pill">Silk Linen Wrapping</span>
            <span className="atelier-pill">Keepsake Cards</span>
          </div>
        </aside>

        <div className="auth-card-panel">
          <div className="auth-header">
            <span className="auth-eyebrow">Maison Pétale Boutique</span>
            <h2>Welcome back</h2>
            <p>Sign in to explore our floral collections and orders.</p>
          </div>

          {formError && (
            <div className="alert error" role="alert" aria-live="polite">
              {formError}
            </div>
          )}

          <form onSubmit={handleLogin} className="form-group" noValidate>
            <div className="input-wrapper">
              <label htmlFor="login-email">Email Address</label>
              <input
                id="login-email"
                type="email"
                placeholder="name@example.com"
                className={`auth-input ${fieldErrors.email ? 'input-error' : ''}`}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, email: '' }));
                }}
                disabled={isLoading}
              />
              {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
            </div>

            <div className="input-wrapper">
              <label htmlFor="login-password">Password</label>
              <div className="password-input-row">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  className={`auth-input ${fieldErrors.password ? 'input-error' : ''}`}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, password: '' }));
                  }}
                  disabled={isLoading}
                />
                <button
                  type="button"
                  className="toggle-password-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              {fieldErrors.password && <span className="field-error">{fieldErrors.password}</span>}
            </div>

            <button type="submit" className="btn-primary" disabled={isLoading}>
              {isLoading ? 'Signing in...' : 'Enter the Boutique'}
            </button>
          </form>

          <div className="auth-footer">
            New to Maison Pétale?{' '}
            <Link to="/signup" className="auth-link">
              Create an account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
