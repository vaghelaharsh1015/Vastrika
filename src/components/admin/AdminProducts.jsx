import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../../services/api';
import { useCart } from '../../context/CartContext';
import { Plus, Edit3, Trash2, Search, X, Star, Eye, EyeOff } from 'lucide-react';
import { formatPrice, PaginationBar, ConfirmDialog } from './AdminShared';

const EMPTY_PRODUCT = {
  name: '',
  category: 'Women',
  subCategory: 'Traditional Wear',
  price: '',
  originalPrice: '',
  discount: 0,
  stockQuantity: 25,
  image: '',
  galleryText: '',
  description: '',
  fabric: 'Pure Silk / Handloom',
  sizes: 'S, M, L, XL',
  colorsText: 'Crimson:#800020',
  isFeatured: false,
  isNewArrival: true,
  isBestSeller: false,
  isActive: true,
};

const AdminProducts = ({ categories = [], onStatsChange }) => {
  const { addToast } = useCart();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [keyword, setKeyword] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_PRODUCT);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 10, includeInactive: 'true' };
      if (keyword.trim()) params.keyword = keyword.trim();
      if (categoryFilter !== 'All') params.category = categoryFilter;
      const res = await api.getProducts(params);
      if (res.success) {
        setProducts(res.data || []);
        setPagination(res.pagination || { page: 1, pages: 1, total: (res.data || []).length });
      }
    } catch {
      addToast('Failed to load products', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, keyword, categoryFilter, addToast]);

  useEffect(() => {
    const t = setTimeout(fetchProducts, 250);
    return () => clearTimeout(t);
  }, [fetchProducts]);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_PRODUCT, category: categories[0]?.name || 'Women' });
    setFormError('');
    setShowModal(true);
  };

  const openEdit = (p) => {
    setEditingId(p._id);
    const galleryList = (p.gallery || []).filter((g) => g && g !== p.image);
    const colorsStr = (p.colors || []).map((c) => `${c.name}:${c.hex}`).join(', ');
    setForm({
      name: p.name || '',
      category: p.category || 'Women',
      subCategory: p.subCategory || '',
      price: p.price ?? '',
      originalPrice: p.originalPrice ?? p.price ?? '',
      discount: p.discount ?? 0,
      stockQuantity: p.stockQuantity ?? 0,
      image: p.image || p.images?.[0] || '',
      galleryText: galleryList.join('\n'),
      description: p.description || '',
      fabric: p.fabric || '',
      sizes: Array.isArray(p.sizes) ? p.sizes.join(', ') : 'S, M, L, XL',
      colorsText: colorsStr || 'Default:#800020',
      isFeatured: Boolean(p.isFeatured),
      isNewArrival: Boolean(p.isNewArrival ?? p.isNew),
      isBestSeller: Boolean(p.isBestSeller),
      isActive: p.isActive !== false,
    });
    setFormError('');
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');

    const price = Number(form.price);
    const stock = Number(form.stockQuantity);
    if (!form.name.trim() || !form.category.trim() || !form.image.trim() || !form.description.trim()) {
      setFormError('Name, category, main image URL, and description are required.');
      return;
    }
    if (Number.isNaN(price) || price < 0) {
      setFormError('Price must be a valid non-negative number.');
      return;
    }
    if (Number.isNaN(stock) || stock < 0) {
      setFormError('Stock quantity cannot be negative.');
      return;
    }

    const extraGallery = form.galleryText
      .split(/[\n,]/)
      .map((s) => s.trim())
      .filter(Boolean);
    const gallery = [form.image.trim(), ...extraGallery.filter((u) => u !== form.image.trim())];

    const colors = form.colorsText
      .split(',')
      .map((entry) => {
        const [name, hex] = entry.split(':').map((s) => s.trim());
        return name ? { name, hex: hex || '#800020' } : null;
      })
      .filter(Boolean);

    const payload = {
      name: form.name.trim(),
      category: form.category.trim(),
      subCategory: form.subCategory.trim(),
      price,
      originalPrice: Number(form.originalPrice || price),
      discount: Math.min(100, Math.max(0, Number(form.discount || 0))),
      stockQuantity: Math.floor(stock),
      inStock: stock > 0,
      image: form.image.trim(),
      gallery,
      description: form.description.trim(),
      fabric: form.fabric.trim(),
      sizes: form.sizes.split(',').map((s) => s.trim()).filter(Boolean),
      colors,
      isFeatured: form.isFeatured,
      isNewArrival: form.isNewArrival,
      isBestSeller: form.isBestSeller,
      isActive: form.isActive,
    };

    setSaving(true);
    try {
      const res = editingId
        ? await api.updateProduct(editingId, payload)
        : await api.createProduct(payload);

      if (res.success) {
        addToast(editingId ? 'Product updated successfully' : 'Product created successfully', 'success');
        setShowModal(false);
        fetchProducts();
        onStatsChange?.();
      } else {
        setFormError(res.message || 'Failed to save product');
      }
    } catch {
      setFormError('Network error saving product');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFlag = async (p, field) => {
    const nextVal = field === 'isActive' ? !(p.isActive !== false) : !p[field];
    const res = await api.updateProduct(p._id, { [field]: nextVal });
    if (res.success) {
      setProducts((prev) => prev.map((item) => (item._id === p._id ? res.data : item)));
      addToast('Product updated', 'success');
    } else {
      addToast(res.message || 'Update failed', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await api.deleteProduct(deleteTarget._id);
    setDeleting(false);
    if (res.success) {
      addToast('Product deleted', 'info');
      setDeleteTarget(null);
      fetchProducts();
      onStatsChange?.();
    } else {
      addToast(res.message || 'Failed to delete product', 'error');
    }
  };

  const categoryNames = ['All', ...Array.from(new Set(categories.map((c) => c.name)))];

  return (
    <div className="admin-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '18px' }}>
        <h2 style={{ margin: 0, fontSize: '1.1rem' }}>Product Management</h2>
        <button className="admin-btn-gold" onClick={openCreate}>
          <Plus size={16} /> Add Product
        </button>
      </div>

      {/* Search & Category Filter */}
      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '18px' }}>
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#B3A898' }} />
          <input
            className="admin-input"
            style={{ paddingLeft: '36px' }}
            placeholder="Search products by name, fabric, tags..."
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <select
          className="admin-select"
          style={{ width: 'auto', minWidth: '170px' }}
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
        >
          {categoryNames.map((name) => (
            <option key={name} value={name}>{name === 'All' ? 'All Categories' : name}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: '#B3A898' }}>Loading products...</div>
      ) : products.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '40px', color: '#B3A898' }}>No products found.</div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Featured</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => {
                const active = p.isActive !== false;
                return (
                  <tr key={p._id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <img src={p.image || p.images?.[0]} alt={p.name} style={{ width: '42px', height: '50px', objectFit: 'cover', borderRadius: '6px' }} />
                        <div>
                          <div style={{ fontWeight: 600, color: '#F9F6F0' }}>{p.name}</div>
                          <div style={{ fontSize: '0.74rem', color: '#B3A898' }}>{p.sizes?.join(', ')}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ color: '#B3A898' }}>{p.category}</td>
                    <td style={{ color: '#C5A059', fontWeight: 600 }}>{formatPrice(p.price)}</td>
                    <td style={{ color: (p.stockQuantity || 0) <= 5 ? '#EF4444' : '#10B981', fontWeight: 600 }}>
                      {p.stockQuantity ?? 0}
                    </td>
                    <td>
                      <button
                        onClick={() => handleToggleFlag(p, 'isFeatured')}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: p.isFeatured ? '#F59E0B' : '#5A4A3A' }}
                        title="Toggle Featured"
                      >
                        <Star size={17} fill={p.isFeatured ? '#F59E0B' : 'none'} />
                      </button>
                    </td>
                    <td>
                      <button
                        onClick={() => handleToggleFlag(p, 'isActive')}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '3px 9px',
                          borderRadius: '20px',
                          border: 'none',
                          fontSize: '0.73rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          background: active ? '#10B98122' : '#EF444422',
                          color: active ? '#10B981' : '#EF4444',
                        }}
                      >
                        {active ? <Eye size={12} /> : <EyeOff size={12} />}
                        {active ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          onClick={() => openEdit(p)}
                          style={{ background: '#3B82F622', color: '#3B82F6', border: 'none', padding: '6px 9px', borderRadius: '6px', cursor: 'pointer' }}
                          title="Edit"
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(p)}
                          style={{ background: '#EF444422', color: '#EF4444', border: 'none', padding: '6px 9px', borderRadius: '6px', cursor: 'pointer' }}
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <PaginationBar page={pagination.page} pages={pagination.pages} total={pagination.total} onPageChange={setPage} />

      {/* Add/Edit Modal */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.82)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '16px' }}>
          <div style={{ background: '#1A120B', border: '1px solid #C5A059', borderRadius: '14px', maxWidth: '640px', width: '100%', padding: '24px', maxHeight: '92vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, color: '#C5A059' }}>{editingId ? 'Edit Product' : 'Add New Product'}</h3>
              <button onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', color: '#F9F6F0', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            {formError && (
              <div style={{ background: '#EF444422', border: '1px solid #EF444455', color: '#FCA5A5', padding: '10px 12px', borderRadius: '8px', marginBottom: '14px', fontSize: '0.84rem' }}>
                {formError}
              </div>
            )}

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '0.78rem', color: '#B3A898', display: 'block', marginBottom: '4px' }}>Product Name *</label>
                <input className="admin-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.78rem', color: '#B3A898', display: 'block', marginBottom: '4px' }}>Category *</label>
                  <input className="admin-input" list="admin-cat-list" required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
                  <datalist id="admin-cat-list">
                    {categories.map((c) => <option key={c._id} value={c.name} />)}
                  </datalist>
                </div>
                <div>
                  <label style={{ fontSize: '0.78rem', color: '#B3A898', display: 'block', marginBottom: '4px' }}>Sub-Category</label>
                  <input className="admin-input" value={form.subCategory} onChange={(e) => setForm({ ...form, subCategory: e.target.value })} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.78rem', color: '#B3A898', display: 'block', marginBottom: '4px' }}>Price (₹) *</label>
                  <input className="admin-input" type="number" min="0" required value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
                </div>
                <div>
                  <label style={{ fontSize: '0.78rem', color: '#B3A898', display: 'block', marginBottom: '4px' }}>Original Price (₹)</label>
                  <input className="admin-input" type="number" min="0" value={form.originalPrice} onChange={(e) => setForm({ ...form, originalPrice: e.target.value })} />
                </div>
                <div>
                  <label style={{ fontSize: '0.78rem', color: '#B3A898', display: 'block', marginBottom: '4px' }}>Stock Quantity *</label>
                  <input className="admin-input" type="number" min="0" required value={form.stockQuantity} onChange={(e) => setForm({ ...form, stockQuantity: e.target.value })} />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', color: '#B3A898', display: 'block', marginBottom: '4px' }}>Main Image URL *</label>
                <input className="admin-input" required value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} />
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', color: '#B3A898', display: 'block', marginBottom: '4px' }}>Additional Gallery Image URLs (one per line)</label>
                <textarea className="admin-textarea" rows={2} value={form.galleryText} onChange={(e) => setForm({ ...form, galleryText: e.target.value })} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.78rem', color: '#B3A898', display: 'block', marginBottom: '4px' }}>Sizes (comma-separated)</label>
                  <input className="admin-input" value={form.sizes} onChange={(e) => setForm({ ...form, sizes: e.target.value })} />
                </div>
                <div>
                  <label style={{ fontSize: '0.78rem', color: '#B3A898', display: 'block', marginBottom: '4px' }}>Colors (Name:#Hex, comma-separated)</label>
                  <input className="admin-input" value={form.colorsText} onChange={(e) => setForm({ ...form, colorsText: e.target.value })} />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', color: '#B3A898', display: 'block', marginBottom: '4px' }}>Description *</label>
                <textarea className="admin-textarea" rows={3} required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>

              <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', fontSize: '0.84rem', color: '#B3A898' }}>
                <label><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Active on Store</label>
                <label><input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} /> Featured</label>
                <label><input type="checkbox" checked={form.isNewArrival} onChange={(e) => setForm({ ...form, isNewArrival: e.target.checked })} /> New Arrival</label>
                <label><input type="checkbox" checked={form.isBestSeller} onChange={(e) => setForm({ ...form, isBestSeller: e.target.checked })} /> Bestseller</label>
              </div>

              <button type="submit" className="admin-btn-gold" disabled={saving} style={{ marginTop: '6px', padding: '11px' }}>
                {saving ? 'Saving...' : editingId ? 'Update Product' : 'Create Product'}
              </button>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Product"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />
    </div>
  );
};

export default AdminProducts;
