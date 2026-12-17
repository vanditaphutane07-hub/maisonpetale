import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiFetch } from '../../api';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import {
  validateAddress,
  validateEmail,
  validateName,
  validatePhone
} from '../../utils/validators';

export default function Checkout() {
  const { items, subtotal, clearCartState } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('new');
  const [saveAddress, setSaveAddress] = useState(false);
  const [addressLabel, setAddressLabel] = useState('Home');

  const [customerDetails, setCustomerDetails] = useState({
    name: '',
    email: '',
    phone: ''
  });
  const [deliveryAddress, setDeliveryAddress] = useState({
    street: '',
    city: '',
    state: '',
    postalCode: ''
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function loadProfile() {
      try {
        const profile = await apiFetch('/api/profile');
        if (!mounted) return;
        const addrs = profile.addresses || [];
        setSavedAddresses(addrs);

        const defaultAddr = addrs.find((a) => a.isDefault) || addrs[0];
        if (defaultAddr) {
          setSelectedAddressId(defaultAddr._id);
          setCustomerDetails({
            name: profile.name || '',
            email: profile.email || '',
            phone: defaultAddr.phone || ''
          });
          setDeliveryAddress({
            street: defaultAddr.street,
            city: defaultAddr.city,
            state: defaultAddr.state,
            postalCode: defaultAddr.postalCode
          });
        } else {
          setCustomerDetails({
            name: profile.name || '',
            email: profile.email || '',
            phone: ''
          });
        }
      } catch {
        // Ignore profile prefill failure
      }
    }
    loadProfile();
    return () => {
      mounted = false;
    };
  }, []);

  const handleSelectSavedAddress = (addrId) => {
    setSelectedAddressId(addrId);
    setFieldErrors({});
    if (addrId === 'new') {
      setDeliveryAddress({ street: '', city: '', state: '', postalCode: '' });
      return;
    }
    const found = savedAddresses.find((a) => a._id === addrId);
    if (found) {
      setDeliveryAddress({
        street: found.street,
        city: found.city,
        state: found.state,
        postalCode: found.postalCode
      });
      setCustomerDetails((prev) => ({ ...prev, phone: found.phone || prev.phone }));
    }
  };

  const validate = () => {
    const errors = {};
    const nameErr = validateName(customerDetails.name);
    if (nameErr) errors.name = nameErr;

    const emailErr = validateEmail(customerDetails.email);
    if (emailErr) errors.email = emailErr;

    const phoneErr = validatePhone(customerDetails.phone);
    if (phoneErr) errors.phone = phoneErr;

    const addrErrs = validateAddress(deliveryAddress, false);
    Object.assign(errors, addrErrs);

    if (selectedAddressId === 'new' && saveAddress && !addressLabel.trim()) {
      errors.addressLabel = 'Label is required when saving an address.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      if (selectedAddressId === 'new' && saveAddress) {
        await apiFetch('/api/profile/addresses', {
          method: 'POST',
          body: JSON.stringify({
            label: addressLabel.trim() || 'Saved Address',
            ...deliveryAddress,
            phone: customerDetails.phone,
            isDefault: savedAddresses.length === 0
          })
        });
      }

      const order = await apiFetch('/api/orders', {
        method: 'POST',
        body: JSON.stringify({ customerDetails, deliveryAddress })
      });

      clearCartState();
      showToast('Order placed successfully!', 'success');
      navigate(`/orders/${order._id}/confirmation`, { replace: true });
    } catch (err) {
      if (err.fields) setFieldErrors(err.fields);
      showToast(err.message || 'Could not place order.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Checkout</h1>
          <p>Enter your contact details and delivery address to complete your order.</p>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="surface-card" style={{ textAlign: 'center' }}>
          <p style={{ marginBottom: '16px' }}>Your cart is empty.</p>
          <Link to="/products" className="btn-primary btn-sm">
            Back to Products
          </Link>
        </div>
      ) : (
        <div className="checkout-grid">
          <form onSubmit={handlePlaceOrder} className="surface-card form-group" noValidate>
            <h3>Customer Details</h3>
            <div className="input-wrapper">
              <label htmlFor="chk-name">Full Name</label>
              <input
                id="chk-name"
                type="text"
                className={`auth-input ${fieldErrors.name ? 'input-error' : ''}`}
                value={customerDetails.name}
                onChange={(e) => {
                  setCustomerDetails({ ...customerDetails, name: e.target.value });
                  setFieldErrors((p) => ({ ...p, name: '' }));
                }}
              />
              {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
            </div>

            <div className="form-row">
              <div className="input-wrapper">
                <label htmlFor="chk-email">Email</label>
                <input
                  id="chk-email"
                  type="email"
                  className={`auth-input ${fieldErrors.email ? 'input-error' : ''}`}
                  value={customerDetails.email}
                  onChange={(e) => {
                    setCustomerDetails({ ...customerDetails, email: e.target.value });
                    setFieldErrors((p) => ({ ...p, email: '' }));
                  }}
                />
                {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
              </div>
              <div className="input-wrapper">
                <label htmlFor="chk-phone">Phone (10-15 digits)</label>
                <input
                  id="chk-phone"
                  type="tel"
                  placeholder="9876543210"
                  className={`auth-input ${fieldErrors.phone ? 'input-error' : ''}`}
                  value={customerDetails.phone}
                  onChange={(e) => {
                    setCustomerDetails({ ...customerDetails, phone: e.target.value });
                    setFieldErrors((p) => ({ ...p, phone: '' }));
                  }}
                />
                {fieldErrors.phone && <span className="field-error">{fieldErrors.phone}</span>}
              </div>
            </div>

            <h3 style={{ marginTop: '8px' }}>Delivery Address</h3>

            {savedAddresses.length > 0 && (
              <div className="input-wrapper">
                <label htmlFor="saved-addr-select">Choose a saved address</label>
                <select
                  id="saved-addr-select"
                  className="auth-select"
                  value={selectedAddressId}
                  onChange={(e) => handleSelectSavedAddress(e.target.value)}
                >
                  {savedAddresses.map((addr) => (
                    <option key={addr._id} value={addr._id}>
                      {addr.label} — {addr.street}, {addr.city} {addr.isDefault ? '(Default)' : ''}
                    </option>
                  ))}
                  <option value="new">+ Enter a new address</option>
                </select>
              </div>
            )}

            <div className="input-wrapper">
              <label htmlFor="chk-street">Street Address</label>
              <input
                id="chk-street"
                type="text"
                placeholder="123 Main St"
                className={`auth-input ${fieldErrors.street ? 'input-error' : ''}`}
                value={deliveryAddress.street}
                onChange={(e) => {
                  setDeliveryAddress({ ...deliveryAddress, street: e.target.value });
                  setFieldErrors((p) => ({ ...p, street: '' }));
                }}
              />
              {fieldErrors.street && <span className="field-error">{fieldErrors.street}</span>}
            </div>

            <div className="form-row">
              <div className="input-wrapper">
                <label htmlFor="chk-city">City</label>
                <input
                  id="chk-city"
                  type="text"
                  className={`auth-input ${fieldErrors.city ? 'input-error' : ''}`}
                  value={deliveryAddress.city}
                  onChange={(e) => {
                    setDeliveryAddress({ ...deliveryAddress, city: e.target.value });
                    setFieldErrors((p) => ({ ...p, city: '' }));
                  }}
                />
                {fieldErrors.city && <span className="field-error">{fieldErrors.city}</span>}
              </div>
              <div className="input-wrapper">
                <label htmlFor="chk-state">State</label>
                <input
                  id="chk-state"
                  type="text"
                  className={`auth-input ${fieldErrors.state ? 'input-error' : ''}`}
                  value={deliveryAddress.state}
                  onChange={(e) => {
                    setDeliveryAddress({ ...deliveryAddress, state: e.target.value });
                    setFieldErrors((p) => ({ ...p, state: '' }));
                  }}
                />
                {fieldErrors.state && <span className="field-error">{fieldErrors.state}</span>}
              </div>
            </div>

            <div className="input-wrapper">
              <label htmlFor="chk-postal">Postal Code</label>
              <input
                id="chk-postal"
                type="text"
                className={`auth-input ${fieldErrors.postalCode ? 'input-error' : ''}`}
                value={deliveryAddress.postalCode}
                onChange={(e) => {
                  setDeliveryAddress({ ...deliveryAddress, postalCode: e.target.value });
                  setFieldErrors((p) => ({ ...p, postalCode: '' }));
                }}
              />
              {fieldErrors.postalCode && (
                <span className="field-error">{fieldErrors.postalCode}</span>
              )}
            </div>

            {selectedAddressId === 'new' && (
              <div className="form-group" style={{ gap: '10px' }}>
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={saveAddress}
                    onChange={(e) => setSaveAddress(e.target.checked)}
                  />
                  Save this address to my profile
                </label>
                {saveAddress && (
                  <div className="input-wrapper">
                    <label htmlFor="chk-addr-label">Address Label</label>
                    <input
                      id="chk-addr-label"
                      type="text"
                      placeholder="Home, Work, etc."
                      className={`auth-input ${fieldErrors.addressLabel ? 'input-error' : ''}`}
                      value={addressLabel}
                      onChange={(e) => {
                        setAddressLabel(e.target.value);
                        setFieldErrors((p) => ({ ...p, addressLabel: '' }));
                      }}
                    />
                    {fieldErrors.addressLabel && (
                      <span className="field-error">{fieldErrors.addressLabel}</span>
                    )}
                  </div>
                )}
              </div>
            )}

            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Placing Order...' : `Place Order ($${subtotal.toFixed(2)})`}
            </button>
          </form>

          {/* Order Summary */}
          <div className="surface-card">
            <h3 style={{ marginBottom: '16px' }}>Order Summary</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '18px' }}>
              {items.map((item) => {
                const product = item.productId;
                if (!product) return null;
                return (
                  <div
                    key={product._id}
                    style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}
                  >
                    <span>
                      {product.name} × {item.quantity}
                    </span>
                    <strong style={{ color: 'var(--text-h)' }}>
                      ${(product.price * item.quantity).toFixed(2)}
                    </strong>
                  </div>
                );
              })}
            </div>
            <div
              style={{
                borderTop: '1px solid var(--border)',
                paddingTop: '14px',
                display: 'flex',
                justifyContent: 'space-between'
              }}
            >
              <strong>Total</strong>
              <strong style={{ color: 'var(--burgundy)', fontSize: '22px', fontFamily: 'var(--heading)' }}>
                ${subtotal.toFixed(2)}
              </strong>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
