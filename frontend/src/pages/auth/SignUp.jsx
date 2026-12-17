import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiFetch } from '../../api';
import { useToast } from '../../context/ToastContext';
import {
  getPasswordStrength,
  validateEmail,
  validateName,
  validatePassword
} from '../../utils/validators';
import FloralCrest from '../../components/FloralCrest';

export default function SignUp() {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const strength = getPasswordStrength(password);

  const validate = () => {
    const errors = {};
    const nameErr = validateName(name);
    if (nameErr) errors.name = nameErr;

    const emailErr = validateEmail(email);
    if (emailErr) errors.email = emailErr;

    const passErr = validatePassword(password);
    if (passErr) errors.password = passErr;

    if (confirmPassword !== password) {
      errors.confirmPassword = 'Passwords do not match.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!validate()) return;

    setIsLoading(true);
    try {
      const data = await apiFetch('/api/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
        skipAuthRedirect: true
      });
      showToast(data.message || 'Account created! Please sign in.', 'success');
      navigate('/login');
    } catch (err) {
      if (err.fields && Object.keys(err.fields).length > 0) {
        setFieldErrors(err.fields);
      }
      setFormError(err.message || 'Registration failed.');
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
              src="/hero-hatbox.jpg"
              alt="Dusty rose velvet floral hatbox"
              className="auth-showcase-photo"
            />
          </div>

          <div className="auth-showcase-copy">
            <h1>
              Curated stems for <em>every</em> celebration.
            </h1>
            <p>
              Join our floral society to save delivery addresses, send bespoke gift hampers, and
              track your arrangements from studio to doorstep.
            </p>
          </div>

          <div className="auth-atelier-notes">
            <span className="atelier-pill">Bespoke Gift Boxes</span>
            <span className="atelier-pill">Preserved Roses</span>
            <span className="atelier-pill">Event Garlands</span>
          </div>
        </aside>

        <div className="auth-card-panel">
          <div className="auth-header">
            <span className="auth-eyebrow">Join the Atelier</span>
            <h2>Create an account</h2>
            <p>Begin curating your floral bouquets and keepsake gifts.</p>
          </div>

          {formError && (
            <div className="alert error" role="alert" aria-live="polite">
              {formError}
            </div>
          )}

          <form onSubmit={handleSignUp} className="form-group" noValidate>
            <div className="input-wrapper">
              <label htmlFor="reg-name">Full Name</label>
              <input
                id="reg-name"
                type="text"
                placeholder="Clara Laurent"
                className={`auth-input ${fieldErrors.name ? 'input-error' : ''}`}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, name: '' }));
                }}
                disabled={isLoading}
              />
              {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
            </div>

            <div className="input-wrapper">
              <label htmlFor="reg-email">Email Address</label>
              <input
                id="reg-email"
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
              <label htmlFor="reg-password">Password</label>
              <div className="password-input-row">
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Min 8 chars, letters & numbers"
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
              {password && (
                <span className={`strength-hint strength-${strength.level}`}>
                  Strength: {strength.label} (use 8+ chars with letters and numbers)
                </span>
              )}
              {fieldErrors.password && <span className="field-error">{fieldErrors.password}</span>}
            </div>

            <div className="input-wrapper">
              <label htmlFor="reg-confirm-password">Confirm Password</label>
              <input
                id="reg-confirm-password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Re-enter your password"
                className={`auth-input ${fieldErrors.confirmPassword ? 'input-error' : ''}`}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, confirmPassword: '' }));
                }}
                disabled={isLoading}
              />
              {fieldErrors.confirmPassword && (
                <span className="field-error">{fieldErrors.confirmPassword}</span>
              )}
            </div>

            <button type="submit" className="btn-primary" disabled={isLoading}>
              {isLoading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <div className="auth-footer">
            Already have an account?{' '}
            <Link to="/login" className="auth-link">
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
