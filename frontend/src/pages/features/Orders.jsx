import { useState, useEffect } from 'react';
import { apiFetch } from '../../api';
import { useToast } from '../../context/ToastContext';

const TIMELINE_STEPS = ['Placed', 'Processing', 'Shipped', 'Delivered'];

export default function Orders() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const data = await apiFetch('/api/orders');
      setOrders(data);
    } catch (err) {
      showToast(err.message || 'Failed to load orders.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleCancelOrder = async (orderId) => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;
    try {
      const updated = await apiFetch(`/api/orders/${orderId}/cancel`, {
        method: 'PUT'
      });
      setOrders((prev) => prev.map((o) => (o._id === orderId ? updated : o)));
      showToast('Order cancelled and stock restored.', 'info');
    } catch (err) {
      showToast(err.message || 'Could not cancel order.', 'error');
    }
  };

  const getStepTime = (order, step) => {
    const entry = (order.statusHistory || []).find((h) => h.status === step);
    return entry ? new Date(entry.at).toLocaleString() : '';
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>My Orders</h1>
          <p>Track your past purchases and current delivery status.</p>
        </div>
      </div>

      {loading ? (
        <div className="surface-card">
          <div className="skeleton skeleton-title" />
          <div className="skeleton skeleton-text" />
        </div>
      ) : orders.length === 0 ? (
        <div className="surface-card">
          <p>You have not placed any orders yet.</p>
        </div>
      ) : (
        orders.map((order) => {
          const isExpanded = expandedId === order._id;
          const canCancel = ['Placed', 'Processing'].includes(order.status);
          const isCancelled = order.status === 'Cancelled';
          const currentStepIdx = TIMELINE_STEPS.indexOf(order.status);

          return (
            <div key={order._id} className="order-card">
              <div className="order-header">
                <div>
                  <p style={{ fontSize: '14px', color: 'var(--text-h)', fontWeight: 600 }}>
                    Order: <code>{order.orderNumber || order._id.slice(-8)}</code>
                  </p>
                  <p style={{ fontSize: '13px', marginTop: '4px' }}>
                    Placed on {new Date(order.createdAt).toLocaleString()}
                  </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <span className={`status-badge status-${order.status}`}>
                    {order.status}
                  </span>
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    onClick={() => setExpandedId(isExpanded ? null : order._id)}
                  >
                    {isExpanded ? 'Hide Details' : 'View Details'}
                  </button>
                  {canCancel && (
                    <button
                      type="button"
                      className="btn-danger btn-sm"
                      onClick={() => handleCancelOrder(order._id)}
                    >
                      Cancel Order
                    </button>
                  )}
                </div>
              </div>

              {/* Status Timeline */}
              {isCancelled ? (
                <div className="timeline-cancelled">
                  Order Cancelled {getStepTime(order, 'Cancelled') && `on ${getStepTime(order, 'Cancelled')}`}
                </div>
              ) : (
                <div className="order-timeline" aria-label="Order progress">
                  {TIMELINE_STEPS.map((step, idx) => {
                    const completed = currentStepIdx >= idx;
                    const stepTime = getStepTime(order, step);
                    return (
                      <div key={step} className={`timeline-step ${completed ? 'completed' : ''}`}>
                        <div className="timeline-dot" />
                        <span className="timeline-label">{step}</span>
                        {stepTime && <span className="timeline-time">{stepTime}</span>}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Items Summary */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '14px', marginBottom: '14px' }}>
                {order.items.map((item, idx) => (
                  <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                    <span>
                      {item.name} × {item.quantity}
                    </span>
                    <span style={{ color: 'var(--text-h)' }}>
                      ${(item.price * item.quantity).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              {isExpanded && (
                <div className="order-extra-details">
                  <p style={{ fontSize: '13px', marginBottom: '4px' }}>
                    <strong>Customer:</strong> {order.customerDetails.name} ({order.customerDetails.email}, {order.customerDetails.phone})
                  </p>
                  <p style={{ fontSize: '13px' }}>
                    <strong>Delivery Address:</strong> {order.deliveryAddress.street},{' '}
                    {order.deliveryAddress.city}, {order.deliveryAddress.state}{' '}
                    {order.deliveryAddress.postalCode}
                  </p>
                </div>
              )}

              <div
                style={{
                  borderTop: '1px solid var(--border)',
                  paddingTop: '12px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '8px'
                }}
              >
                <span style={{ fontSize: '13px' }}>
                  Ship to: {order.deliveryAddress.street}, {order.deliveryAddress.city}
                </span>
                <strong style={{ color: 'var(--text-h)', fontSize: '17px' }}>
                  Total: ${order.totalAmount.toFixed(2)}
                </strong>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
