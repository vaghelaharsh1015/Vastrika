import React, { useState, useEffect } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { api } from '../services/api';
import { User, MapPin, Plus, Trash2, Save, ShoppingBag, Sparkles } from 'lucide-react';

const Profile = () => {
  const { user, isAuthenticated, updateUser } = useAuth();
  const { addToast } = useCart();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [password, setPassword] = useState('');
  const [addresses, setAddresses] = useState(user?.addresses || []);
  const [saving, setSaving] = useState(false);

  const [newAddress, setNewAddress] = useState({
    fullName: '',
    phone: '',
    street: '',
    city: '',
    state: '',
    pincode: '',
    isDefault: false,
  });
  const [showAddForm, setShowAddForm] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setPhone(user.phone || '');
      setAddresses(user.addresses || []);
    }
  }, [user]);

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      addToast('Name cannot be empty', 'error');
      return;
    }
    if (password && password.length < 6) {
      addToast('New password must be at least 6 characters', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        phone: phone.trim(),
        addresses,
      };
      if (password) payload.password = password;

      const res = await api.updateProfile(payload);
      if (res.success && res.data) {
        updateUser(res.data);
        setPassword('');
        addToast('Profile updated successfully ✨', 'success');
      } else {
        addToast(res.message || 'Failed to update profile', 'error');
      }
    } catch {
      addToast('Network error updating profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAddAddress = (e) => {
    e.preventDefault();
    if (
      !newAddress.fullName.trim() ||
      !newAddress.phone.trim() ||
      !newAddress.street.trim() ||
      !newAddress.city.trim() ||
      !newAddress.state.trim() ||
      !newAddress.pincode.trim()
    ) {
      addToast('Please fill in all address fields', 'error');
      return;
    }
    const updated = newAddress.isDefault
      ? addresses.map((a) => ({ ...a, isDefault: false }))
      : [...addresses];
    updated.push({ ...newAddress, isDefault: newAddress.isDefault || updated.length === 0 });
    setAddresses(updated);
    setNewAddress({
      fullName: '',
      phone: '',
      street: '',
      city: '',
      state: '',
      pincode: '',
      isDefault: false,
    });
    setShowAddForm(false);
    addToast('Address added — click Save Profile to persist', 'info');
  };

  const handleRemoveAddress = (idx) => {
    setAddresses((prev) => prev.filter((_, i) => i !== idx));
  };

  return (
    <div className="section-padding container" style={{ maxWidth: '900px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '32px' }}>
        <div>
          <span className="section-tag">
            <Sparkles size={14} /> PATRON ACCOUNT
          </span>
          <h1 style={{ fontSize: '2.2rem', color: 'var(--maroon-primary)', margin: '4px 0 0' }}>
            My Profile
          </h1>
        </div>
        <Link to="/orders" className="btn btn-outline btn-sm">
          <ShoppingBag size={16} /> View Order History
        </Link>
      </div>

      <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
        {/* Personal Info */}
        <div style={{ background: 'var(--bg-card)', padding: '28px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)' }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--maroon-primary)', marginBottom: '20px' }}>
            <User size={18} /> Personal Details
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px' }}>Full Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={{ width: '100%', padding: '10px 14px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px' }}>Email Address</label>
              <input
                type="email"
                disabled
                value={user?.email || ''}
                style={{ width: '100%', padding: '10px 14px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-light)', background: 'var(--bg-surface)', color: 'var(--text-muted)' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px' }}>Phone Number</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                style={{ width: '100%', padding: '10px 14px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px' }}>New Password (optional)</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Leave blank to keep current"
                style={{ width: '100%', padding: '10px 14px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}
              />
            </div>
          </div>
        </div>

        {/* Saved Addresses */}
        <div style={{ background: 'var(--bg-card)', padding: '28px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--maroon-primary)', margin: 0 }}>
              <MapPin size={18} /> Saved Shipping Addresses
            </h3>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setShowAddForm(!showAddForm)}
            >
              <Plus size={15} /> {showAddForm ? 'Cancel' : 'Add Address'}
            </button>
          </div>

          {addresses.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No saved addresses yet.</p>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px', marginBottom: '16px' }}>
              {addresses.map((addr, idx) => (
                <div key={idx} style={{ padding: '14px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-light)', background: 'var(--bg-surface)', position: 'relative' }}>
                  <button
                    type="button"
                    onClick={() => handleRemoveAddress(idx)}
                    style={{ position: 'absolute', top: '10px', right: '10px', color: '#EF4444' }}
                    aria-label="Remove address"
                  >
                    <Trash2 size={15} />
                  </button>
                  <div style={{ fontWeight: 700, color: 'var(--maroon-primary)', marginBottom: '4px' }}>{addr.fullName}</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-body)', lineHeight: 1.5 }}>
                    {addr.street}, {addr.city}, {addr.state} - {addr.pincode}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px' }}>{addr.phone}</div>
                </div>
              ))}
            </div>
          )}

          {showAddForm && (
            <div style={{ marginTop: '16px', padding: '18px', borderRadius: 'var(--radius-sm)', border: '1px dashed var(--gold-accent)', background: '#FFFDF9' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', marginBottom: '12px' }}>
                <input
                  type="text"
                  placeholder="Recipient Full Name *"
                  value={newAddress.fullName}
                  onChange={(e) => setNewAddress({ ...newAddress, fullName: e.target.value })}
                  style={{ padding: '9px 12px', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)' }}
                />
                <input
                  type="tel"
                  placeholder="Phone Number *"
                  value={newAddress.phone}
                  onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                  style={{ padding: '9px 12px', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)' }}
                />
                <input
                  type="text"
                  placeholder="Street / House No. *"
                  value={newAddress.street}
                  onChange={(e) => setNewAddress({ ...newAddress, street: e.target.value })}
                  style={{ padding: '9px 12px', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', gridColumn: '1 / -1' }}
                />
                <input
                  type="text"
                  placeholder="City *"
                  value={newAddress.city}
                  onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                  style={{ padding: '9px 12px', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)' }}
                />
                <input
                  type="text"
                  placeholder="State *"
                  value={newAddress.state}
                  onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                  style={{ padding: '9px 12px', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)' }}
                />
                <input
                  type="text"
                  placeholder="PIN Code *"
                  value={newAddress.pincode}
                  onChange={(e) => setNewAddress({ ...newAddress, pincode: e.target.value })}
                  style={{ padding: '9px 12px', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)' }}
                />
              </div>
              <button type="button" className="btn btn-primary btn-sm" onClick={handleAddAddress}>
                Add to List
              </button>
            </div>
          )}
        </div>

        <div>
          <button type="submit" className="btn btn-primary btn-lg" disabled={saving}>
            <Save size={18} />
            <span>{saving ? 'Saving Changes...' : 'Save Profile'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default Profile;
