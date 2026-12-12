import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { Search, Shield, Ban, CheckCircle, Trash2, Eye, X } from 'lucide-react';
import { formatPrice, formatDate, StatusBadge, PaginationBar, ConfirmDialog } from './AdminShared';

const AdminUsers = ({ onStatsChange }) => {
  const { user: currentUser } = useAuth();
  const { addToast } = useCart();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [keyword, setKeyword] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  const [detailsModal, setDetailsModal] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 15 };
      if (keyword.trim()) params.keyword = keyword.trim();
      if (roleFilter) params.role = roleFilter;
      const res = await api.getAllUsers(params);
      if (res.success) {
        setUsers(res.data || []);
        setPagination(res.pagination || { page: 1, pages: 1, total: (res.data || []).length });
      }
    } catch {
      addToast('Failed to load users', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, keyword, roleFilter, addToast]);

  useEffect(() => {
    const t = setTimeout(fetchUsers, 250);
    return () => clearTimeout(t);
  }, [fetchUsers]);

  const handleToggleBlock = async (u) => {
    const res = await api.updateAdminUser(u._id, { isBlocked: !u.isBlocked });
    if (res.success) {
      setUsers((prev) => prev.map((item) => (item._id === u._id ? { ...item, ...res.data } : item)));
      addToast(`User ${!u.isBlocked ? 'blocked' : 'unblocked'} successfully`, 'success');
    } else {
      addToast(res.message || 'Action failed', 'error');
    }
  };

  const handleRoleChange = async (u, role) => {
    const res = await api.updateAdminUser(u._id, { role });
    if (res.success) {
      setUsers((prev) => prev.map((item) => (item._id === u._id ? { ...item, ...res.data } : item)));
      addToast(`User role updated to ${role}`, 'success');
    } else {
      addToast(res.message || 'Role update failed', 'error');
    }
  };

  const handleViewDetails = async (u) => {
    const res = await api.getAdminUserDetails(u._id);
    if (res.success) {
      setDetailsModal(res.data);
    } else {
      addToast(res.message || 'Failed to load user details', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await api.deleteAdminUser(deleteTarget._id);
    setDeleting(false);
    if (res.success) {
      addToast('User deleted safely (order history preserved)', 'info');
      setDeleteTarget(null);
      fetchUsers();
      onStatsChange?.();
    } else {
      addToast(res.message || 'Delete failed', 'error');
    }
  };

  return (
    <div className="admin-card">
      <h2 style={{ margin: '0 0 18px', fontSize: '1.1rem' }}>User Management</h2>

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '18px' }}>
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search size={15} style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', color: '#B3A898' }} />
          <input
            className="admin-input"
            style={{ paddingLeft: '34px' }}
            placeholder="Search users by name or email..."
            value={keyword}
            onChange={(e) => { setKeyword(e.target.value); setPage(1); }}
          />
        </div>
        <select
          className="admin-select"
          style={{ width: 'auto', minWidth: '150px' }}
          value={roleFilter}
          onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}
        >
          <option value="">All Roles</option>
          <option value="user">Customers</option>
          <option value="admin">Admins</option>
        </select>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: '#B3A898' }}>Loading users...</div>
      ) : users.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '40px', color: '#B3A898' }}>No users found.</div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Orders</th>
                <th>Status</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const isSelf = String(u._id) === String(currentUser?._id);
                return (
                  <tr key={u._id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{u.name} {isSelf && <span style={{ fontSize: '0.7rem', color: '#C5A059' }}>(You)</span>}</div>
                      <div style={{ fontSize: '0.75rem', color: '#B3A898' }}>{u.email}</div>
                    </td>
                    <td>
                      <select
                        className="admin-select"
                        style={{ padding: '4px 8px', fontSize: '0.78rem', width: 'auto' }}
                        value={u.role}
                        disabled={isSelf}
                        onChange={(e) => handleRoleChange(u, e.target.value)}
                      >
                        <option value="user">user</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td style={{ color: '#C5A059', fontWeight: 600 }}>
                      {u.orderCount || 0} ({formatPrice(u.totalSpent || 0)})
                    </td>
                    <td>
                      <span
                        style={{
                          padding: '3px 9px',
                          borderRadius: '20px',
                          fontSize: '0.72rem',
                          fontWeight: 600,
                          background: u.isBlocked ? '#EF444422' : '#10B98122',
                          color: u.isBlocked ? '#EF4444' : '#10B981',
                        }}
                      >
                        {u.isBlocked ? 'Blocked' : 'Active'}
                      </span>
                    </td>
                    <td style={{ color: '#B3A898', fontSize: '0.78rem' }}>{formatDate(u.createdAt)}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          onClick={() => handleViewDetails(u)}
                          style={{ background: '#3B82F622', color: '#3B82F6', border: 'none', padding: '6px 9px', borderRadius: '6px', cursor: 'pointer' }}
                          title="View Details & Orders"
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          onClick={() => handleToggleBlock(u)}
                          disabled={isSelf}
                          style={{
                            background: u.isBlocked ? '#10B98122' : '#F59E0B22',
                            color: u.isBlocked ? '#10B981' : '#F59E0B',
                            border: 'none',
                            padding: '6px 9px',
                            borderRadius: '6px',
                            cursor: isSelf ? 'not-allowed' : 'pointer',
                            opacity: isSelf ? 0.4 : 1,
                          }}
                          title={u.isBlocked ? 'Unblock User' : 'Block User'}
                        >
                          {u.isBlocked ? <CheckCircle size={14} /> : <Ban size={14} />}
                        </button>
                        <button
                          onClick={() => setDeleteTarget(u)}
                          disabled={isSelf}
                          style={{
                            background: '#EF444422',
                            color: '#EF4444',
                            border: 'none',
                            padding: '6px 9px',
                            borderRadius: '6px',
                            cursor: isSelf ? 'not-allowed' : 'pointer',
                            opacity: isSelf ? 0.4 : 1,
                          }}
                          title="Delete User"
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

      {/* User Details & Order History Modal */}
      {detailsModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.82)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '16px' }}>
          <div style={{ background: '#1A120B', border: '1px solid #C5A059', borderRadius: '14px', maxWidth: '600px', width: '100%', padding: '24px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, color: '#C5A059', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Shield size={18} /> {detailsModal.user.name}
              </h3>
              <button onClick={() => setDetailsModal(null)} style={{ background: 'none', border: 'none', color: '#F9F6F0', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            <div style={{ fontSize: '0.84rem', color: '#B3A898', marginBottom: '16px', lineHeight: 1.7 }}>
              <div>Email: <strong style={{ color: '#F9F6F0' }}>{detailsModal.user.email}</strong></div>
              <div>Phone: <strong style={{ color: '#F9F6F0' }}>{detailsModal.user.phone || '—'}</strong></div>
              <div>Role: <strong style={{ color: '#C5A059' }}>{detailsModal.user.role}</strong> · Status: <strong>{detailsModal.user.isBlocked ? 'Blocked' : 'Active'}</strong></div>
            </div>
            <h4 style={{ margin: '0 0 10px', fontSize: '0.9rem', color: '#C5A059' }}>
              Order History ({detailsModal.orders.length})
            </h4>
            {detailsModal.orders.length === 0 ? (
              <p style={{ color: '#B3A898', fontSize: '0.84rem' }}>No orders placed by this user.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {detailsModal.orders.map((o) => (
                  <div key={o._id} style={{ background: '#0D0906', padding: '10px 12px', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem' }}>
                    <div>
                      <span style={{ color: '#C5A059', fontFamily: 'monospace' }}>#{o._id.slice(-6).toUpperCase()}</span>
                      <span style={{ color: '#B3A898', marginLeft: '10px' }}>{formatDate(o.createdAt)}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <StatusBadge status={o.orderStatus} />
                      <strong style={{ color: '#10B981' }}>{formatPrice(o.totalPrice)}</strong>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete User Account"
        message={`Delete "${deleteTarget?.name}" (${deleteTarget?.email})? Existing orders will be preserved for accounting.`}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />
    </div>
  );
};

export default AdminUsers;
