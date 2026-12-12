import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../../services/api';
import { useCart } from '../../context/CartContext';
import { AlertTriangle, Save } from 'lucide-react';
import { formatPrice, PaginationBar } from './AdminShared';

const AdminInventory = ({ onStatsChange }) => {
  const { addToast } = useCart();
  const [filter, setFilter] = useState('all'); // all | low | out
  const [products, setProducts] = useState([]);
  const [stockDrafts, setStockDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [savingId, setSavingId] = useState(null);

  const fetchInventory = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 15, includeInactive: 'true' };
      if (filter === 'low') params.stockStatus = 'low';
      if (filter === 'out') params.stockStatus = 'out';
      const res = await api.getProducts(params);
      if (res.success) {
        const list = res.data || [];
        setProducts(list);
        setPagination(res.pagination || { page: 1, pages: 1, total: list.length });
        const drafts = {};
        list.forEach((p) => { drafts[p._id] = p.stockQuantity ?? 0; });
        setStockDrafts(drafts);
      }
    } catch {
      addToast('Failed to load inventory', 'error');
    } finally {
      setLoading(false);
    }
  }, [filter, page, addToast]);

  useEffect(() => {
    fetchInventory();
  }, [fetchInventory]);

  const handleSaveStock = async (p) => {
    const qty = Number(stockDrafts[p._id]);
    if (Number.isNaN(qty) || qty < 0 || !Number.isInteger(qty)) {
      addToast('Stock must be a non-negative whole number', 'error');
      return;
    }
    setSavingId(p._id);
    const res = await api.updateProductStock(p._id, qty);
    setSavingId(null);

    if (res.success) {
      addToast(`Updated stock for "${p.name}" to ${qty}`, 'success');
      fetchInventory();
      onStatsChange?.();
    } else {
      addToast(res.message || 'Stock update failed', 'error');
    }
  };

  return (
    <div className="admin-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '18px' }}>
        <h2 style={{ margin: 0, fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <AlertTriangle size={18} style={{ color: '#F59E0B' }} /> Inventory Management
        </h2>
        <div style={{ display: 'flex', gap: '8px' }}>
          {[
            { id: 'all', label: 'All Stock' },
            { id: 'low', label: 'Low Stock (≤5)' },
            { id: 'out', label: 'Out of Stock' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => { setFilter(t.id); setPage(1); }}
              className={filter === t.id ? 'admin-btn-gold' : 'admin-btn-ghost'}
              style={{ padding: '6px 12px', fontSize: '0.8rem' }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: '#B3A898' }}>Loading inventory...</div>
      ) : products.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '40px', color: '#B3A898' }}>No products in this inventory view.</div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Status</th>
                <th>Stock Quantity</th>
                <th>Update</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => {
                const qty = p.stockQuantity ?? 0;
                const badge =
                  qty <= 0
                    ? { label: 'Out of Stock', color: '#EF4444', bg: '#EF444422' }
                    : qty <= 5
                    ? { label: 'Low Stock', color: '#F59E0B', bg: '#F59E0B22' }
                    : { label: 'In Stock', color: '#10B981', bg: '#10B98122' };
                return (
                  <tr key={p._id}>
                    <td style={{ fontWeight: 600 }}>{p.name}</td>
                    <td style={{ color: '#B3A898' }}>{p.category}</td>
                    <td style={{ color: '#C5A059' }}>{formatPrice(p.price)}</td>
                    <td>
                      <span style={{ padding: '3px 9px', borderRadius: '20px', fontSize: '0.72rem', fontWeight: 600, background: badge.bg, color: badge.color }}>
                        {badge.label}
                      </span>
                    </td>
                    <td style={{ width: '120px' }}>
                      <input
                        type="number"
                        min="0"
                        className="admin-input"
                        style={{ padding: '6px 10px', width: '90px' }}
                        value={stockDrafts[p._id] ?? qty}
                        onChange={(e) => setStockDrafts((prev) => ({ ...prev, [p._id]: e.target.value }))}
                      />
                    </td>
                    <td>
                      <button
                        className="admin-btn-ghost"
                        style={{ padding: '6px 12px', fontSize: '0.78rem' }}
                        disabled={savingId === p._id}
                        onClick={() => handleSaveStock(p)}
                      >
                        <Save size={13} /> {savingId === p._id ? 'Saving...' : 'Save'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <PaginationBar page={pagination.page} pages={pagination.pages} total={pagination.total} onPageChange={setPage} />
    </div>
  );
};

export default AdminInventory;
