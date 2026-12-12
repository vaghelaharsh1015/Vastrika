import React, { useState } from 'react';
import { api } from '../../services/api';
import { useCart } from '../../context/CartContext';
import { Plus, Edit3, Trash2, X, Layers } from 'lucide-react';
import { ConfirmDialog } from './AdminShared';

const AdminCategories = ({ categories = [], onRefresh }) => {
  const { addToast } = useCart();
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', image: '', isActive: true });
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [reassignTo, setReassignTo] = useState('');
  const [deleting, setDeleting] = useState(false);

  const openCreate = () => {
    setEditingId(null);
    setForm({ name: '', description: '', image: '', isActive: true });
    setShowModal(true);
  };

  const openEdit = (cat) => {
    setEditingId(cat._id);
    setForm({
      name: cat.name || '',
      description: cat.description || '',
      image: cat.image || '',
      isActive: cat.isActive !== false,
    });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      addToast('Category name is required', 'error');
      return;
    }
    setSaving(true);
    const res = editingId
      ? await api.updateCategory(editingId, form)
      : await api.createCategory(form);
    setSaving(false);

    if (res.success) {
      addToast(editingId ? 'Category updated' : 'Category created', 'success');
      setShowModal(false);
      onRefresh?.();
    } else {
      addToast(res.message || 'Failed to save category', 'error');
    }
  };

  const openDelete = (cat) => {
    const others = categories.filter((c) => c._id !== cat._id);
    setReassignTo(others[0]?.name || '');
    setDeleteTarget(cat);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await api.deleteCategory(
      deleteTarget._id,
      deleteTarget.productCount > 0 ? reassignTo : ''
    );
    setDeleting(false);

    if (res.success) {
      addToast(res.message || 'Category deleted', 'info');
      setDeleteTarget(null);
      onRefresh?.();
    } else {
      addToast(res.message || 'Cannot delete category', 'error');
    }
  };

  return (
    <div className="admin-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '10px' }}>
        <h2 style={{ margin: 0, fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Layers size={18} style={{ color: '#C5A059' }} /> Category Management
        </h2>
        <button className="admin-btn-gold" onClick={openCreate}>
          <Plus size={16} /> Add Category
        </button>
      </div>

      {categories.length === 0 ? (
        <p style={{ color: '#B3A898' }}>No categories found.</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Category</th>
                <th>Description</th>
                <th>Products</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((c) => (
                <tr key={c._id}>
                  <td style={{ fontWeight: 600, color: '#F9F6F0' }}>{c.name}</td>
                  <td style={{ color: '#B3A898', fontSize: '0.82rem' }}>{c.description || '—'}</td>
                  <td style={{ color: '#C5A059', fontWeight: 700 }}>{c.productCount || 0}</td>
                  <td>
                    <span style={{ padding: '3px 9px', borderRadius: '20px', fontSize: '0.72rem', fontWeight: 600, background: c.isActive !== false ? '#10B98122' : '#EF444422', color: c.isActive !== false ? '#10B981' : '#EF4444' }}>
                      {c.isActive !== false ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button onClick={() => openEdit(c)} style={{ background: '#3B82F622', color: '#3B82F6', border: 'none', padding: '6px 9px', borderRadius: '6px', cursor: 'pointer' }}>
                        <Edit3 size={14} />
                      </button>
                      <button onClick={() => openDelete(c)} style={{ background: '#EF444422', color: '#EF4444', border: 'none', padding: '6px 9px', borderRadius: '6px', cursor: 'pointer' }}>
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
          <div style={{ background: '#1A120B', border: '1px solid #C5A059', borderRadius: '14px', maxWidth: '460px', width: '100%', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, color: '#C5A059' }}>{editingId ? 'Edit Category' : 'Add Category'}</h3>
              <button onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', color: '#F9F6F0', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <input className="admin-input" required placeholder="Category Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <input className="admin-input" placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              <input className="admin-input" placeholder="Image URL" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} />
              <label style={{ fontSize: '0.84rem', color: '#B3A898' }}>
                <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Active
              </label>
              <button type="submit" className="admin-btn-gold" disabled={saving}>
                {saving ? 'Saving...' : editingId ? 'Update Category' : 'Create Category'}
              </button>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Category"
        message={
          deleteTarget?.productCount > 0
            ? `"${deleteTarget.name}" has ${deleteTarget.productCount} product(s). Select a replacement category to reassign them safely before deletion:`
            : `Delete category "${deleteTarget?.name}"?`
        }
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      >
        {deleteTarget?.productCount > 0 && (
          <select
            className="admin-select"
            value={reassignTo}
            onChange={(e) => setReassignTo(e.target.value)}
          >
            {categories
              .filter((c) => c._id !== deleteTarget._id)
              .map((c) => (
                <option key={c._id} value={c.name}>{c.name}</option>
              ))}
          </select>
        )}
      </ConfirmDialog>
    </div>
  );
};

export default AdminCategories;
