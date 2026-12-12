import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../../services/api';
import { useCart } from '../../context/CartContext';
import { Plus, Edit3, Trash2, Tag, X } from 'lucide-react';
import { formatPrice, formatDate, ConfirmDialog } from './AdminShared';

const EMPTY_COUPON = {
  code: '',
  description: '',
  discountType: 'percentage',
  discountValue: 10,
  minOrderAmount: 0,
  maxDiscount: '',
  usageLimit: '',
  expiresAt: '',
  isActive: true,
};

const AdminCoupons = () => {
  const { addToast } = useCart();
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_COUPON);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchCoupons = useCallback(async () => {
    setLoading(true);
    const res = await api.getCoupons();
    if (res.success) setCoupons(res.data || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchCoupons();
  }, [fetchCoupons]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_COUPON);
    setShowModal(true);
  };

  const openEdit = (c) => {
    setEditingId(c._id);
    setForm({
      code: c.code || '',
      description: c.description || '',
      discountType: c.discountType || 'percentage',
      discountValue: c.discountValue ?? 10,
      minOrderAmount: c.minOrderAmount ?? 0,
      maxDiscount: c.maxDiscount ?? '',
      usageLimit: c.usageLimit ?? '',
      expiresAt: c.expiresAt ? new Date(c.expiresAt).toISOString().slice(0, 10) : '',
      isActive: c.isActive !== false,
    });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.code.trim()) {
      addToast('Coupon code is required', 'error');
      return;
    }
    setSaving(true);
    const payload = {
      ...form,
      code: form.code.trim().toUpperCase(),
      discountValue: Number(form.discountValue),
      minOrderAmount: Number(form.minOrderAmount || 0),
      maxDiscount: form.maxDiscount ? Number(form.maxDiscount) : null,
      usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
      expiresAt: form.expiresAt || null,
    };

    const res = editingId
      ? await api.updateCoupon(editingId, payload)
      : await api.createCoupon(payload);
    setSaving(false);

    if (res.success) {
      addToast(editingId ? 'Coupon updated' : 'Coupon created', 'success');
      setShowModal(false);
      fetchCoupons();
    } else {
      addToast(res.message || 'Failed to save coupon', 'error');
    }
  };

  const handleToggleActive = async (c) => {
    const res = await api.updateCoupon(c._id, { isActive: !c.isActive });
    if (res.success) {
      setCoupons((prev) => prev.map((item) => (item._id === c._id ? res.data : item)));
      addToast(`Coupon ${!c.isActive ? 'activated' : 'deactivated'}`, 'success');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await api.deleteCoupon(deleteTarget._id);
    setDeleting(false);
    if (res.success) {
      addToast('Coupon deleted', 'info');
      setDeleteTarget(null);
      fetchCoupons();
    } else {
      addToast(res.message || 'Failed to delete coupon', 'error');
    }
  };

  return (
    <div className="admin-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '10px' }}>
        <h2 style={{ margin: 0, fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Tag size={18} style={{ color: '#C5A059' }} /> Coupon & Discount Management
        </h2>
        <button className="admin-btn-gold" onClick={openCreate}>
          <Plus size={16} /> Create Coupon
        </button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: '#B3A898' }}>Loading coupons...</div>
      ) : coupons.length === 0 ? (
        <p style={{ color: '#B3A898' }}>No coupons created yet.</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Discount</th>
                <th>Min Order</th>
                <th>Usage</th>
                <th>Expires</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {coupons.map((c) => (
                <tr key={c._id}>
                  <td>
                    <div style={{ fontWeight: 700, color: '#C5A059', fontFamily: 'monospace', fontSize: '0.92rem' }}>{c.code}</div>
                    <div style={{ fontSize: '0.75rem', color: '#B3A898' }}>{c.description}</div>
                  </td>
                  <td style={{ fontWeight: 600 }}>
                    {c.discountType === 'fixed' ? formatPrice(c.discountValue) : `${c.discountValue}%`}
                  </td>
                  <td style={{ color: '#B3A898' }}>{formatPrice(c.minOrderAmount)}</td>
                  <td style={{ color: '#B3A898' }}>
                    {c.usedCount || 0} / {c.usageLimit ?? '∞'}
                  </td>
                  <td style={{ color: '#B3A898', fontSize: '0.78rem' }}>{c.expiresAt ? formatDate(c.expiresAt) : 'No expiry'}</td>
                  <td>
                    <button
                      onClick={() => handleToggleActive(c)}
                      style={{
                        padding: '3px 9px',
                        borderRadius: '20px',
                        border: 'none',
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        background: c.isActive ? '#10B98122' : '#EF444422',
                        color: c.isActive ? '#10B981' : '#EF4444',
                      }}
                    >
                      {c.isActive ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button onClick={() => openEdit(c)} style={{ background: '#3B82F622', color: '#3B82F6', border: 'none', padding: '6px 9px', borderRadius: '6px', cursor: 'pointer' }}>
                        <Edit3 size={14} />
                      </button>
                      <button onClick={() => setDeleteTarget(c)} style={{ background: '#EF444422', color: '#EF4444', border: 'none', padding: '6px 9px', borderRadius: '6px', cursor: 'pointer' }}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.82)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '16px' }}>
          <div style={{ background: '#1A120B', border: '1px solid #C5A059', borderRadius: '14px', maxWidth: '480px', width: '100%', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, color: '#C5A059' }}>{editingId ? 'Edit Coupon' : 'Create Coupon'}</h3>
              <button onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', color: '#F9F6F0', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <input className="admin-input" required placeholder="Coupon Code (e.g. FESTIVE15) *" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} />
              <input className="admin-input" placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <select className="admin-select" value={form.discountType} onChange={(e) => setForm({ ...form, discountType: e.target.value })}>
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed Amount (₹)</option>
                </select>
                <input className="admin-input" type="number" min="1" required placeholder="Value *" value={form.discountValue} onChange={(e) => setForm({ ...form, discountValue: e.target.value })} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <input className="admin-input" type="number" min="0" placeholder="Min Order (₹)" value={form.minOrderAmount} onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })} />
                <input className="admin-input" type="number" min="1" placeholder="Usage Limit (optional)" value={form.usageLimit} onChange={(e) => setForm({ ...form, usageLimit: e.target.value })} />
              </div>
              <div>
                <label style={{ fontSize: '0.76rem', color: '#B3A898', display: 'block', marginBottom: '4px' }}>Expiry Date (optional)</label>
                <input className="admin-input" type="date" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} />
              </div>
              <label style={{ fontSize: '0.84rem', color: '#B3A898' }}>
                <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Active
              </label>
              <button type="submit" className="admin-btn-gold" disabled={saving}>
                {saving ? 'Saving...' : editingId ? 'Update Coupon' : 'Create Coupon'}
              </button>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Coupon"
        message={`Delete coupon "${deleteTarget?.code}"?`}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />
    </div>
  );
};

export default AdminCoupons;
