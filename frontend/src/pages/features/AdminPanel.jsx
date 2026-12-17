import { useState, useEffect } from 'react';
import { apiFetch } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { validateProduct } from '../../utils/validators';

const CATEGORIES = [
  'Fresh Bouquets',
  'Custom Arrangements',
  'Preserved Flowers',
  'Dried Flowers',
  'Floral Hampers',
  'Gift Boxes',
  'Vases',
  'Wedding & Event'
];
const ALL_STATUSES = ['All', 'Placed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
const VALID_TRANSITIONS = {
  Placed: ['Processing', 'Shipped', 'Cancelled'],
  Processing: ['Shipped', 'Delivered', 'Cancelled'],
  Shipped: ['Delivered'],
  Delivered: [],
  Cancelled: []
};

export default function AdminPanel() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('products'); // products | users | orders
  const [stats, setStats] = useState({ totalUsers: 0, totalProducts: 0, totalOrders: 0, totalRevenue: 0 });
  const [products, setProducts] = useState([]);
  const [users, setUsers] = useState([]);
  const [orders, setOrders] = useState([]);

  // Order filters
  const [orderStatusFilter, setOrderStatusFilter] = useState('All');
  const [orderSearch, setOrderSearch] = useState('');

  // Product form state
  const [editingId, setEditingId] = useState(null);
  const [productForm, setProductForm] = useState({
    name: '',
    description: '',
    price: '',
    category: 'Fresh Bouquets',
    stock: ''
  });
  const [imageFile, setImageFile] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const loadStats = async () => {
    try {
      const data = await apiFetch('/api/admin/stats');
      setStats(data);
    } catch {
      // Ignore stats error
    }
  };

  const loadProducts = async () => {
    try {
      const data = await apiFetch('/api/products?limit=50');
      setProducts(data.products || []);
    } catch (err) {
      showToast(err.message || 'Failed to load products.', 'error');
    }
  };

  const loadUsers = async () => {
    try {
      const data = await apiFetch('/api/admin/users');
      setUsers(data);
    } catch (err) {
      showToast(err.message || 'Failed to load users.', 'error');
    }
  };

  const loadOrders = async () => {
    try {
      const data = await apiFetch('/api/orders/all');
      setOrders(data);
    } catch (err) {
      showToast(err.message || 'Failed to load orders.', 'error');
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  useEffect(() => {
    if (activeTab === 'products') loadProducts();
    if (activeTab === 'users') loadUsers();
    if (activeTab === 'orders') loadOrders();
  }, [activeTab]);

  const resetProductForm = () => {
    setEditingId(null);
    setProductForm({ name: '', description: '', price: '', category: 'Fresh Bouquets', stock: '' });
    setImageFile(null);
    setFieldErrors({});
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    const errors = validateProduct(productForm);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const body = new FormData();
    body.append('name', productForm.name);
    body.append('description', productForm.description);
    body.append('price', productForm.price);
    body.append('category', productForm.category);
    body.append('stock', productForm.stock);
    if (imageFile) body.append('image', imageFile);

    const path = editingId ? `/api/products/${editingId}` : '/api/products';
    const method = editingId ? 'PUT' : 'POST';

    setSaving(true);
    try {
      await apiFetch(path, { method, body });
      showToast(editingId ? 'Product updated!' : 'Product added!', 'success');
      resetProductForm();
      loadProducts();
      loadStats();
    } catch (err) {
      if (err.fields) setFieldErrors(err.fields);
      showToast(err.message || 'Failed to save product.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleEditClick = (product) => {
    setEditingId(product._id);
    setProductForm({
      name: product.name,
      description: product.description,
      price: String(product.price),
      category: product.category,
      stock: String(product.stock)
    });
    setImageFile(null);
    setFieldErrors({});
  };

  const handleDeleteProduct = async (id, name) => {
    if (!window.confirm(`Delete "${name}"? Existing order snapshots will remain intact.`)) return;
    try {
      await apiFetch(`/api/products/${id}`, { method: 'DELETE' });
      showToast('Product deleted.', 'info');
      loadProducts();
      loadStats();
    } catch (err) {
      showToast(err.message || 'Failed to delete product.', 'error');
    }
  };

  const handleToggleRole = async (u) => {
    const newRole = u.role === 'admin' ? 'user' : 'admin';
    try {
      await apiFetch(`/api/admin/users/${u._id}/role`, {
        method: 'PUT',
        body: JSON.stringify({ role: newRole })
      });
      showToast(`Updated ${u.name} to ${newRole}.`, 'success');
      loadUsers();
    } catch (err) {
      showToast(err.message || 'Failed to update role.', 'error');
    }
  };

  const handleOrderStatusChange = async (orderId, newStatus) => {
    try {
      await apiFetch(`/api/orders/${orderId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus })
      });
      showToast('Order status updated.', 'success');
      loadOrders();
      loadStats();
    } catch (err) {
      showToast(err.message || 'Failed to update status.', 'error');
    }
  };

  const filteredOrders = orders.filter((o) => {
    if (orderStatusFilter !== 'All' && o.status !== orderStatusFilter) {
      return false;
    }
    if (orderSearch.trim()) {
      const q = orderSearch.trim().toLowerCase();
      const orderNum = (o.orderNumber || o._id).toLowerCase();
      const email = (o.customerDetails?.email || o.userId?.email || '').toLowerCase();
      return orderNum.includes(q) || email.includes(q);
    }
    return true;
  });

  return (
    <div className="page-container">
      <div className="surface-card">
        <div className="page-header" style={{ marginBottom: '20px' }}>
          <div>
            <h2>Atelier Studio &amp; Admin</h2>
            <p>Curate floral collections, manage members, and oversee bouquet deliveries.</p>
          </div>
        </div>

        {/* Dashboard Summary Cards */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Total Users</div>
            <div className="stat-value">{stats.totalUsers}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Total Products</div>
            <div className="stat-value">{stats.totalProducts}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Total Orders</div>
            <div className="stat-value">{stats.totalOrders}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Revenue (Active)</div>
            <div className="stat-value" style={{ color: 'var(--burgundy)' }}>
              ${stats.totalRevenue.toFixed(2)}
            </div>
          </div>
        </div>

        <div className="profile-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'products'}
            className={`tab-btn ${activeTab === 'products' ? 'active' : ''}`}
            onClick={() => setActiveTab('products')}
          >
            Manage Products
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'users'}
            className={`tab-btn ${activeTab === 'users' ? 'active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            Manage Users
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'orders'}
            className={`tab-btn ${activeTab === 'orders' ? 'active' : ''}`}
            onClick={() => setActiveTab('orders')}
          >
            View All Orders
          </button>
        </div>

        {/* TAB 1: Manage Products */}
        {activeTab === 'products' && (
          <div>
            <form onSubmit={handleSaveProduct} className="form-group" style={{ marginBottom: '32px' }} noValidate>
              <h3>{editingId ? 'Edit Product' : 'Add New Product'}</h3>
              <div className="form-row">
                <div className="input-wrapper">
                  <label htmlFor="adm-prod-name">Product Name</label>
                  <input
                    id="adm-prod-name"
                    type="text"
                    className={`auth-input ${fieldErrors.name ? 'input-error' : ''}`}
                    value={productForm.name}
                    onChange={(e) => {
                      setProductForm({ ...productForm, name: e.target.value });
                      setFieldErrors((p) => ({ ...p, name: '' }));
                    }}
                  />
                  {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
                </div>
                <div className="input-wrapper">
                  <label htmlFor="adm-prod-cat">Category</label>
                  <select
                    id="adm-prod-cat"
                    className={`auth-select ${fieldErrors.category ? 'input-error' : ''}`}
                    value={productForm.category}
                    onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                  {fieldErrors.category && <span className="field-error">{fieldErrors.category}</span>}
                </div>
              </div>

              <div className="form-row">
                <div className="input-wrapper">
                  <label htmlFor="adm-prod-price">Price ($)</label>
                  <input
                    id="adm-prod-price"
                    type="number"
                    step="0.01"
                    min="0"
                    className={`auth-input ${fieldErrors.price ? 'input-error' : ''}`}
                    value={productForm.price}
                    onChange={(e) => {
                      setProductForm({ ...productForm, price: e.target.value });
                      setFieldErrors((p) => ({ ...p, price: '' }));
                    }}
                  />
                  {fieldErrors.price && <span className="field-error">{fieldErrors.price}</span>}
                </div>
                <div className="input-wrapper">
                  <label htmlFor="adm-prod-stock">Stock</label>
                  <input
                    id="adm-prod-stock"
                    type="number"
                    min="0"
                    className={`auth-input ${fieldErrors.stock ? 'input-error' : ''}`}
                    value={productForm.stock}
                    onChange={(e) => {
                      setProductForm({ ...productForm, stock: e.target.value });
                      setFieldErrors((p) => ({ ...p, stock: '' }));
                    }}
                  />
                  {fieldErrors.stock && <span className="field-error">{fieldErrors.stock}</span>}
                </div>
              </div>

              <div className="input-wrapper">
                <label htmlFor="adm-prod-desc">Description</label>
                <textarea
                  id="adm-prod-desc"
                  className={`auth-textarea ${fieldErrors.description ? 'input-error' : ''}`}
                  value={productForm.description}
                  onChange={(e) => {
                    setProductForm({ ...productForm, description: e.target.value });
                    setFieldErrors((p) => ({ ...p, description: '' }));
                  }}
                />
                {fieldErrors.description && (
                  <span className="field-error">{fieldErrors.description}</span>
                )}
              </div>

              <div className="input-wrapper">
                <label htmlFor="adm-prod-img">
                  Product Image {editingId && '(optional when editing)'}
                </label>
                <input
                  id="adm-prod-img"
                  type="file"
                  accept="image/*"
                  className="auth-input"
                  onChange={(e) => setImageFile(e.target.files[0] || null)}
                />
              </div>

              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                <button type="submit" className="btn-primary btn-sm" disabled={saving}>
                  {saving ? 'Saving...' : editingId ? 'Update Product' : 'Add Product'}
                </button>
                {editingId && (
                  <button type="button" className="btn-secondary btn-sm" onClick={resetProductForm}>
                    Cancel Edit
                  </button>
                )}
              </div>
            </form>

            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Stock</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p._id}>
                      <td style={{ color: 'var(--text-h)' }}>{p.name}</td>
                      <td>{p.category}</td>
                      <td>${p.price.toFixed(2)}</td>
                      <td>{p.stock}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button
                            type="button"
                            className="btn-secondary btn-sm"
                            onClick={() => handleEditClick(p)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn-danger btn-sm"
                            onClick={() => handleDeleteProduct(p._id, p.name)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: Manage Users */}
        {activeTab === 'users' && (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const isSelf = currentUser && u.email === currentUser.email;
                  return (
                    <tr key={u._id}>
                      <td style={{ color: 'var(--text-h)' }}>
                        {u.name} {isSelf && '(You)'}
                      </td>
                      <td>{u.email}</td>
                      <td>
                        <span className="product-category">{u.role}</span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn-secondary btn-sm"
                          disabled={isSelf && u.role === 'admin'}
                          onClick={() => handleToggleRole(u)}
                        >
                          Make {u.role === 'admin' ? 'User' : 'Admin'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 3: View All Orders */}
        {activeTab === 'orders' && (
          <div>
            <div className="form-row" style={{ marginBottom: '20px' }}>
              <input
                type="text"
                aria-label="Search orders by order number or customer email"
                className="auth-input"
                placeholder="Search by order number or customer email..."
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
              />
              <select
                aria-label="Filter orders by status"
                className="auth-select"
                value={orderStatusFilter}
                onChange={(e) => setOrderStatusFilter(e.target.value)}
              >
                {ALL_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s === 'All' ? 'All Statuses' : s}
                  </option>
                ))}
              </select>
            </div>

            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Order #</th>
                    <th>Customer</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th>Update Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.map((o) => {
                    const nextOptions = VALID_TRANSITIONS[o.status] || [];
                    const isTerminal = nextOptions.length === 0;
                    return (
                      <tr key={o._id}>
                        <td><code>{o.orderNumber || o._id.slice(-8)}</code></td>
                        <td>
                          <div style={{ color: 'var(--text-h)' }}>
                            {o.customerDetails?.name || o.userId?.name}
                          </div>
                          <div style={{ fontSize: '12px' }}>
                            {o.customerDetails?.email || o.userId?.email}
                          </div>
                        </td>
                        <td>${o.totalAmount.toFixed(2)}</td>
                        <td>
                          <span className={`status-badge status-${o.status}`}>{o.status}</span>
                        </td>
                        <td>
                          <select
                            aria-label={`Update status for order ${o.orderNumber || o._id}`}
                            className="auth-select"
                            style={{ width: 'auto', padding: '6px 10px' }}
                            value={o.status}
                            disabled={isTerminal}
                            onChange={(e) => handleOrderStatusChange(o._id, e.target.value)}
                          >
                            <option value={o.status}>{o.status}</option>
                            {nextOptions.map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
