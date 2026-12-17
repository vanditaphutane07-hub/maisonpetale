import { Link, useNavigate } from 'react-router-dom';
import { apiFetch, getImageUrl, PLACEHOLDER_IMAGE } from '../../api';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';

export default function Cart() {
  const { items, subtotal, itemCount, hasInvalidItems, loading, setCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const updateQuantity = async (productId, newQuantity) => {
    try {
      const updated = await apiFetch(`/api/cart/${productId}`, {
        method: 'PUT',
        body: JSON.stringify({ quantity: newQuantity })
      });
      setCart(updated);
    } catch (err) {
      showToast(err.message || 'Failed to update quantity.', 'error');
    }
  };

  const removeItem = async (productId, productName) => {
    if (!window.confirm(`Remove "${productName}" from your cart?`)) return;
    try {
      const updated = await apiFetch(`/api/cart/${productId}`, {
        method: 'DELETE'
      });
      setCart(updated);
      showToast('Item removed from cart.', 'info');
    } catch (err) {
      showToast(err.message || 'Failed to remove item.', 'error');
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Your Bouquet Bag</h1>
          <p>Review your curated blooms and keepsake gifts before checkout.</p>
        </div>
      </div>

      {hasInvalidItems && (
        <div className="alert error" role="alert">
          Some items in your cart are unavailable or exceed current stock. Please adjust or remove them before checking out.
        </div>
      )}

      {loading ? (
        <div className="surface-card">
          <div className="skeleton skeleton-title" />
          <div className="skeleton skeleton-text" />
        </div>
      ) : items.length === 0 ? (
        <div className="surface-card" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <h3 style={{ marginBottom: '8px' }}>Your bouquet bag is empty</h3>
          <p style={{ marginBottom: '18px' }}>Explore our fresh stems, preserved roses, and bespoke gift hampers.</p>
          <Link to="/products" className="btn-primary btn-sm">
            Explore the Boutique
          </Link>
        </div>
      ) : (
        <>
          <div className="cart-list">
            {items.map((item) => {
              const product = item.productId;
              if (item.deleted || !product) {
                return (
                  <div key={item._id} className="cart-item">
                    <div className="cart-item-info">
                      <div>
                        <h3 style={{ fontSize: '18px', color: '#9f2936' }}>
                          Product no longer available
                        </h3>
                        <p style={{ fontSize: '13px' }}>Please remove this item to proceed.</p>
                      </div>
                    </div>
                  </div>
                );
              }

              const itemSubtotal = product.price * item.quantity;
              const atMaxStock = item.quantity >= item.availableStock;

              return (
                <div key={product._id} className="cart-item">
                  <div className="cart-item-info">
                    <img
                      src={getImageUrl(product.image)}
                      alt={product.name}
                      className="cart-thumb"
                      onError={(e) => {
                        e.currentTarget.src = PLACEHOLDER_IMAGE;
                      }}
                    />
                    <div>
                      <h3 style={{ fontSize: '17px', marginBottom: '4px' }}>{product.name}</h3>
                      <p style={{ fontSize: '14px' }}>
                        ${product.price.toFixed(2)} each &middot; Stock: {item.availableStock}
                      </p>
                      {item.exceedsStock && (
                        <p className="field-error">
                          Only {item.availableStock} left in stock. Please reduce quantity.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="qty-controls">
                    <button
                      type="button"
                      className="qty-btn"
                      aria-label={`Decrease quantity of ${product.name}`}
                      onClick={() => updateQuantity(product._id, item.quantity - 1)}
                    >
                      -
                    </button>
                    <span style={{ minWidth: '24px', textAlign: 'center', color: 'var(--text-h)' }}>
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      className="qty-btn"
                      aria-label={`Increase quantity of ${product.name}`}
                      disabled={atMaxStock}
                      onClick={() => updateQuantity(product._id, item.quantity + 1)}
                    >
                      +
                    </button>
                  </div>

                  <div style={{ minWidth: '90px', textAlign: 'right', color: 'var(--text-h)', fontWeight: 600 }}>
                    ${itemSubtotal.toFixed(2)}
                  </div>

                  <button
                    type="button"
                    className="btn-danger btn-sm"
                    onClick={() => removeItem(product._id, product.name)}
                  >
                    Remove
                  </button>
                </div>
              );
            })}
          </div>

          <div className="cart-summary">
            <div>
              <p style={{ fontSize: '14px' }}>
                Items: <strong style={{ color: 'var(--text-h)' }}>{itemCount}</strong> &middot;
                Subtotal: <strong style={{ color: 'var(--text-h)' }}>${subtotal.toFixed(2)}</strong>
              </p>
              <h2 style={{ marginTop: '4px' }}>Total: ${subtotal.toFixed(2)}</h2>
            </div>
            <button
              type="button"
              className="btn-primary btn-sm"
              style={{ padding: '14px 28px', fontSize: '16px' }}
              disabled={items.length === 0 || hasInvalidItems}
              onClick={() => navigate('/checkout')}
            >
              Proceed to Checkout
            </button>
          </div>
        </>
      )}
    </div>
  );
}
