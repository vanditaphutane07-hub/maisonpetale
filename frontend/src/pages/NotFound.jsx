import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="page-container">
      <div className="surface-card" style={{ maxWidth: '540px', margin: '56px auto', textAlign: 'center', padding: '44px 32px' }}>
        <span className="auth-eyebrow">Maison Pétale</span>
        <h1 style={{ fontSize: '56px', marginBottom: '8px', color: 'var(--burgundy)' }}>404</h1>
        <h2 style={{ marginBottom: '12px' }}>Page Not Found</h2>
        <p style={{ marginBottom: '24px', lineHeight: 1.65 }}>
          The garden path you followed does not exist or has been moved. Return to our boutique to
          browse seasonal blooms.
        </p>
        <Link to="/products" className="btn-primary btn-sm">
          Return to Boutique
        </Link>
      </div>
    </div>
  );
}
