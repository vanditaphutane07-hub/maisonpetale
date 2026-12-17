import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiFetch } from '../../api';

export default function OrderConfirmation() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function loadOrder() {
      setLoading(true);
      try {
        const data = await apiFetch(`/api/orders/${id}`);
        if (mounted) setOrder(data);
      } catch (err) {
        if (mounted) setError(err.message || 'Could not load order confirmation.');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadOrder();
    return () => {
      mounted = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="page-container">
        <div className="surface-card" style={{ maxWidth: '640px', margin: '24px auto' }}>
          <div className="skeleton skeleton-title" />
          <div className="skeleton skeleton-text" />
          <div className="skeleton skeleton-text" />
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="page-container">
        <div className="surface-card" style={{ maxWidth: '600px', margin: '24px auto', textAlign: 'center' }}>
          <h2 style={{ marginBottom: '12px' }}>Order Not Found</h2>
          <p style={{ marginBottom: '20px' }}>{error}</p>
          <Link to="/orders" className="btn-primary btn-sm">
            View My Orders
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="surface-card" style={{ maxWidth: '640px', margin: '24px auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <span className="hero-eyebrow" style={{ marginBottom: '12px' }}>
            Atelier Confirmation
          </span>
          <h2 style={{ color: 'var(--sage-deep)', marginBottom: '8px' }}>Order Confirmed!</h2>
          <p>Thank you for choosing Maison Pétale. Our florists are preparing your blooms.</p>
          <p style={{ marginTop: '12px', color: 'var(--text-h)' }}>
            Order Number: <code>{order.orderNumber}</code>
          </p>
        </div>

        <div style={{ borderTop: '1px solid var(--border)', paddingTop: '16px', marginBottom: '16px' }}>
          <h3 style={{ marginBottom: '10px', fontSize: '16px' }}>Items Ordered</h3>
          {order.items.map((item, idx) => (
            <div
              key={idx}
              style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', marginBottom: '8px' }}
            >
              <span>
                {item.name} × {item.quantity}
              </span>
              <strong style={{ color: 'var(--text-h)' }}>
                ${(item.price * item.quantity).toFixed(2)}
              </strong>
            </div>
          ))}
        </div>

        <div style={{ borderTop: '1px solid var(--border)', paddingTop: '16px', marginBottom: '20px' }}>
          <h3 style={{ marginBottom: '6px', fontSize: '16px' }}>Delivery Address</h3>
          <p style={{ fontSize: '14px' }}>
            {order.customerDetails.name} ({order.customerDetails.phone})
          </p>
          <p style={{ fontSize: '14px' }}>
            {order.deliveryAddress.street}, {order.deliveryAddress.city},{' '}
            {order.deliveryAddress.state} {order.deliveryAddress.postalCode}
          </p>
          <p style={{ marginTop: '12px', color: 'var(--text-h)', fontSize: '18px' }}>
            <strong>Total Paid:</strong> ${order.totalAmount.toFixed(2)}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to="/orders" className="btn-primary btn-sm">
            View My Orders
          </Link>
          <Link to="/products" className="btn-secondary btn-sm">
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
