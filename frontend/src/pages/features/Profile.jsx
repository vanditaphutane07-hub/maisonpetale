import { useState, useEffect } from 'react';
import { apiFetch, getImageUrl, PLACEHOLDER_IMAGE } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { validateAddress, validateName, validatePassword } from '../../utils/validators';

const EMPTY_ADDRESS = {
  label: '',
  street: '',
  city: '',
  state: '',
  postalCode: '',
  phone: '',
  isDefault: false
};

export default function Profile() {
  const { updateUser } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('view'); // view | edit | password | addresses
  const [profile, setProfile] = useState(null);
  const [formData, setFormData] = useState({ name: '', bio: '' });
  const [passData, setPassData] = useState({ currentPassword: '', newPassword: '' });
  const [avatarFile, setAvatarFile] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // Delivery addresses state
  const [addresses, setAddresses] = useState([]);
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [addrForm, setAddrForm] = useState(EMPTY_ADDRESS);
  const [addrErrors, setAddrErrors] = useState({});

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const data = await apiFetch('/api/profile');
        if (!mounted) return;
        setProfile(data);
        setFormData({ name: data.name || '', bio: data.bio || '' });
        setAddresses(data.addresses || []);
      } catch (err) {
        showToast(err.message || 'Failed to load profile.', 'error');
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, []);

  const switchTab = (tabName) => {
    setActiveTab(tabName);
    setFieldErrors({});
    setAddrErrors({});
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    const errors = {};
    const nameErr = validateName(formData.name);
    if (nameErr) errors.name = nameErr;
    if ((formData.bio || '').length > 300) {
      errors.bio = 'Bio must be at most 300 characters.';
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    try {
      const data = await apiFetch('/api/profile', {
        method: 'PUT',
        body: JSON.stringify(formData)
      });
      setProfile(data.user);
      updateUser({ name: data.user.name });
      showToast('Profile updated successfully!', 'success');
    } catch (err) {
      if (err.fields) setFieldErrors(err.fields);
      showToast(err.message || 'Failed to update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    e.preventDefault();
    if (!avatarFile) {
      showToast('Please choose an image file first.', 'error');
      return;
    }

    const body = new FormData();
    body.append('avatar', avatarFile);

    setSaving(true);
    try {
      const data = await apiFetch('/api/profile/avatar', {
        method: 'PUT',
        body
      });
      setProfile(data.user);
      updateUser({ profilePic: data.user.profilePic });
      setAvatarFile(null);
      showToast('Profile picture updated!', 'success');
    } catch (err) {
      showToast(err.message || 'Upload failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    const errors = {};
    if (!passData.currentPassword) errors.currentPassword = 'Current password is required.';
    const newPassErr = validatePassword(passData.newPassword);
    if (newPassErr) errors.newPassword = newPassErr;
    if (passData.currentPassword && passData.currentPassword === passData.newPassword) {
      errors.newPassword = 'New password must differ from your current password.';
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    try {
      await apiFetch('/api/change-password', {
        method: 'PUT',
        body: JSON.stringify(passData)
      });
      setPassData({ currentPassword: '', newPassword: '' });
      showToast('Password changed successfully!', 'success');
    } catch (err) {
      if (err.fields) setFieldErrors(err.fields);
      showToast(err.message || 'Failed to change password.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    const errors = validateAddress(addrForm, true);
    setAddrErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    try {
      const path = editingAddressId
        ? `/api/profile/addresses/${editingAddressId}`
        : '/api/profile/addresses';
      const method = editingAddressId ? 'PUT' : 'POST';

      const updatedAddresses = await apiFetch(path, {
        method,
        body: JSON.stringify(addrForm)
      });
      setAddresses(updatedAddresses);
      setEditingAddressId(null);
      setAddrForm(EMPTY_ADDRESS);
      showToast(editingAddressId ? 'Address updated!' : 'Address added!', 'success');
    } catch (err) {
      if (err.fields) setAddrErrors(err.fields);
      showToast(err.message || 'Failed to save address.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAddress = async (id) => {
    if (!window.confirm('Delete this saved address?')) return;
    try {
      const updatedAddresses = await apiFetch(`/api/profile/addresses/${id}`, {
        method: 'DELETE'
      });
      setAddresses(updatedAddresses);
      showToast('Address deleted.', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to delete address.', 'error');
    }
  };

  const handleSetDefaultAddress = async (id) => {
    try {
      const updatedAddresses = await apiFetch(`/api/profile/addresses/${id}/default`, {
        method: 'PUT'
      });
      setAddresses(updatedAddresses);
      showToast('Default address updated.', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to set default address.', 'error');
    }
  };

  if (!profile) {
    return (
      <div className="page-container">
        <div className="profile-card">
          <div className="skeleton skeleton-title" />
          <div className="skeleton skeleton-text" />
          <div className="skeleton skeleton-text" />
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="profile-card">
        <div className="page-header" style={{ marginBottom: '20px' }}>
          <h2>My Profile</h2>
          <span className="product-category">{profile.role}</span>
        </div>

        <div className="profile-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'view'}
            className={`tab-btn ${activeTab === 'view' ? 'active' : ''}`}
            onClick={() => switchTab('view')}
          >
            View Profile
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'edit'}
            className={`tab-btn ${activeTab === 'edit' ? 'active' : ''}`}
            onClick={() => switchTab('edit')}
          >
            Edit Profile
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'password'}
            className={`tab-btn ${activeTab === 'password' ? 'active' : ''}`}
            onClick={() => switchTab('password')}
          >
            Change Password
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'addresses'}
            className={`tab-btn ${activeTab === 'addresses' ? 'active' : ''}`}
            onClick={() => switchTab('addresses')}
          >
            Delivery Addresses ({addresses.length})
          </button>
        </div>

        {/* TAB 1: View Profile */}
        {activeTab === 'view' && (
          <div>
            <div className="profile-avatar-row">
              {profile.profilePic ? (
                <img
                  src={getImageUrl(profile.profilePic)}
                  alt={`${profile.name}'s avatar`}
                  className="avatar-img"
                  onError={(e) => {
                    e.currentTarget.src = PLACEHOLDER_IMAGE;
                  }}
                />
              ) : (
                <div className="avatar-placeholder" aria-hidden="true">
                  {profile.name ? profile.name.charAt(0).toUpperCase() : 'U'}
                </div>
              )}

              <form onSubmit={handleAvatarUpload} className="avatar-upload-form">
                <input
                  type="file"
                  accept="image/*"
                  aria-label="Choose profile picture"
                  className="auth-input"
                  style={{ padding: '8px', width: 'auto' }}
                  onChange={(e) => setAvatarFile(e.target.files[0] || null)}
                />
                <button type="submit" className="btn-primary btn-sm" disabled={saving}>
                  {saving ? 'Uploading...' : 'Upload Avatar'}
                </button>
              </form>
            </div>

            <div className="profile-info">
              <p><strong>Name:</strong> {profile.name}</p>
              <p><strong>Email:</strong> {profile.email}</p>
              <p><strong>Role:</strong> {profile.role}</p>
              <p><strong>Bio:</strong> {profile.bio}</p>
            </div>
          </div>
        )}

        {/* TAB 2: Edit Profile */}
        {activeTab === 'edit' && (
          <form onSubmit={handleUpdateProfile} className="form-group" noValidate>
            <div className="input-wrapper">
              <label htmlFor="profile-name">Full Name</label>
              <input
                id="profile-name"
                type="text"
                className={`auth-input ${fieldErrors.name ? 'input-error' : ''}`}
                value={formData.name}
                onChange={(e) => {
                  setFormData({ ...formData, name: e.target.value });
                  setFieldErrors((prev) => ({ ...prev, name: '' }));
                }}
              />
              {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
            </div>
            <div className="input-wrapper">
              <label htmlFor="profile-bio">Bio</label>
              <textarea
                id="profile-bio"
                className={`auth-textarea ${fieldErrors.bio ? 'input-error' : ''}`}
                value={formData.bio}
                onChange={(e) => {
                  setFormData({ ...formData, bio: e.target.value });
                  setFieldErrors((prev) => ({ ...prev, bio: '' }));
                }}
                placeholder="Tell us about yourself..."
              />
              {fieldErrors.bio && <span className="field-error">{fieldErrors.bio}</span>}
            </div>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        )}

        {/* TAB 3: Change Password */}
        {activeTab === 'password' && (
          <form onSubmit={handleChangePassword} className="form-group" noValidate>
            <div className="input-wrapper">
              <label htmlFor="current-password">Current Password</label>
              <input
                id="current-password"
                type="password"
                className={`auth-input ${fieldErrors.currentPassword ? 'input-error' : ''}`}
                value={passData.currentPassword}
                onChange={(e) => {
                  setPassData({ ...passData, currentPassword: e.target.value });
                  setFieldErrors((prev) => ({ ...prev, currentPassword: '' }));
                }}
              />
              {fieldErrors.currentPassword && (
                <span className="field-error">{fieldErrors.currentPassword}</span>
              )}
            </div>
            <div className="input-wrapper">
              <label htmlFor="new-password">New Password</label>
              <input
                id="new-password"
                type="password"
                className={`auth-input ${fieldErrors.newPassword ? 'input-error' : ''}`}
                value={passData.newPassword}
                onChange={(e) => {
                  setPassData({ ...passData, newPassword: e.target.value });
                  setFieldErrors((prev) => ({ ...prev, newPassword: '' }));
                }}
                placeholder="Min 8 chars, letters & numbers"
              />
              {fieldErrors.newPassword && (
                <span className="field-error">{fieldErrors.newPassword}</span>
              )}
            </div>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        )}

        {/* TAB 4: Delivery Addresses */}
        {activeTab === 'addresses' && (
          <div>
            <form onSubmit={handleSaveAddress} className="form-group" style={{ marginBottom: '28px' }} noValidate>
              <h3>{editingAddressId ? 'Edit Address' : 'Add New Address'}</h3>
              <div className="form-row">
                <div className="input-wrapper">
                  <label htmlFor="addr-label">Label (e.g. Home, Work)</label>
                  <input
                    id="addr-label"
                    type="text"
                    className={`auth-input ${addrErrors.label ? 'input-error' : ''}`}
                    value={addrForm.label}
                    onChange={(e) => {
                      setAddrForm({ ...addrForm, label: e.target.value });
                      setAddrErrors((prev) => ({ ...prev, label: '' }));
                    }}
                  />
                  {addrErrors.label && <span className="field-error">{addrErrors.label}</span>}
                </div>
                <div className="input-wrapper">
                  <label htmlFor="addr-phone">Phone (10-15 digits)</label>
                  <input
                    id="addr-phone"
                    type="tel"
                    className={`auth-input ${addrErrors.phone ? 'input-error' : ''}`}
                    value={addrForm.phone}
                    onChange={(e) => {
                      setAddrForm({ ...addrForm, phone: e.target.value });
                      setAddrErrors((prev) => ({ ...prev, phone: '' }));
                    }}
                  />
                  {addrErrors.phone && <span className="field-error">{addrErrors.phone}</span>}
                </div>
              </div>

              <div className="input-wrapper">
                <label htmlFor="addr-street">Street Address</label>
                <input
                  id="addr-street"
                  type="text"
                  className={`auth-input ${addrErrors.street ? 'input-error' : ''}`}
                  value={addrForm.street}
                  onChange={(e) => {
                    setAddrForm({ ...addrForm, street: e.target.value });
                    setAddrErrors((prev) => ({ ...prev, street: '' }));
                  }}
                />
                {addrErrors.street && <span className="field-error">{addrErrors.street}</span>}
              </div>

              <div className="form-row">
                <div className="input-wrapper">
                  <label htmlFor="addr-city">City</label>
                  <input
                    id="addr-city"
                    type="text"
                    className={`auth-input ${addrErrors.city ? 'input-error' : ''}`}
                    value={addrForm.city}
                    onChange={(e) => {
                      setAddrForm({ ...addrForm, city: e.target.value });
                      setAddrErrors((prev) => ({ ...prev, city: '' }));
                    }}
                  />
                  {addrErrors.city && <span className="field-error">{addrErrors.city}</span>}
                </div>
                <div className="input-wrapper">
                  <label htmlFor="addr-state">State</label>
                  <input
                    id="addr-state"
                    type="text"
                    className={`auth-input ${addrErrors.state ? 'input-error' : ''}`}
                    value={addrForm.state}
                    onChange={(e) => {
                      setAddrForm({ ...addrForm, state: e.target.value });
                      setAddrErrors((prev) => ({ ...prev, state: '' }));
                    }}
                  />
                  {addrErrors.state && <span className="field-error">{addrErrors.state}</span>}
                </div>
              </div>

              <div className="form-row">
                <div className="input-wrapper">
                  <label htmlFor="addr-postal">Postal Code</label>
                  <input
                    id="addr-postal"
                    type="text"
                    className={`auth-input ${addrErrors.postalCode ? 'input-error' : ''}`}
                    value={addrForm.postalCode}
                    onChange={(e) => {
                      setAddrForm({ ...addrForm, postalCode: e.target.value });
                      setAddrErrors((prev) => ({ ...prev, postalCode: '' }));
                    }}
                  />
                  {addrErrors.postalCode && (
                    <span className="field-error">{addrErrors.postalCode}</span>
                  )}
                </div>
                <div className="input-wrapper" style={{ justifyContent: 'flex-end' }}>
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={addrForm.isDefault}
                      onChange={(e) => setAddrForm({ ...addrForm, isDefault: e.target.checked })}
                    />
                    Set as default address
                  </label>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button type="submit" className="btn-primary btn-sm" disabled={saving}>
                  {saving ? 'Saving...' : editingAddressId ? 'Update Address' : 'Add Address'}
                </button>
                {editingAddressId && (
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    onClick={() => {
                      setEditingAddressId(null);
                      setAddrForm(EMPTY_ADDRESS);
                      setAddrErrors({});
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            {addresses.length === 0 ? (
              <p>No saved delivery addresses yet.</p>
            ) : (
              <div className="address-list">
                {addresses.map((addr) => (
                  <div key={addr._id} className="address-item">
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                        <strong style={{ color: 'var(--text-h)' }}>{addr.label}</strong>
                        {addr.isDefault && <span className="product-category">Default</span>}
                      </div>
                      <p style={{ fontSize: '14px' }}>
                        {addr.street}, {addr.city}, {addr.state} {addr.postalCode}
                      </p>
                      <p style={{ fontSize: '13px' }}>Phone: {addr.phone}</p>
                    </div>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      {!addr.isDefault && (
                        <button
                          type="button"
                          className="btn-secondary btn-sm"
                          onClick={() => handleSetDefaultAddress(addr._id)}
                        >
                          Set Default
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn-secondary btn-sm"
                        onClick={() => {
                          setEditingAddressId(addr._id);
                          setAddrForm({
                            label: addr.label,
                            street: addr.street,
                            city: addr.city,
                            state: addr.state,
                            postalCode: addr.postalCode,
                            phone: addr.phone,
                            isDefault: addr.isDefault
                          });
                          setAddrErrors({});
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn-danger btn-sm"
                        onClick={() => handleDeleteAddress(addr._id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
