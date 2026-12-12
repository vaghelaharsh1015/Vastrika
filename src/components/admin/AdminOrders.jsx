import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../../services/api';
import { useCart } from '../../context/CartContext';
import { Search, Eye, X } from 'lucide-react';
import { formatPrice, formatDate, StatusBadge, PaginationBar } from './AdminShared';

const ORDER_STATUSES = ['Placed', 'Processing', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled'];

const AdminOrders = ({ onStatsChange }) => {
  const { addToast } = useCart();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });

  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [selectedOrder, setSelectedOrder] = useState(null);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 15 };
      if (keyword.trim()) params.keyword = keyword.trim();
      if (statusFilter) params.status = statusFilter;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const res = await api.getAllOrders(params);
      if (res.success) {
        setOrders(res.data || []);
        setPagination(res.pagination || { page: 1, pages: 1, total: (res.data || []).length });
      }
    } catch {
      addToast('Failed to load orders', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, keyword, statusFilter, startDate, endDate, addToast]);

  useEffect(() => {
    const t = setTimeout(fetchOrders, 250);
    return () => clearTimeout(t);
  }, [fetchOrders]);

  const handleStatusChange = async (orderId, orderStatus) => {
    const res = await api.updateOrderStatus(orderId, { orderStatus });
    if (res.success) {
      setOrders((prev) => prev.map((o) => (o._id === orderId ? res.data : o)));
      if (selectedOrder?._id === orderId) setSelectedOrder(res.data);
      addToast('Order status updated', 'success');
      onStatsChange?.();
    } else {
      addToast(res.message || 'Failed to update order status', 'error');
    }
  };

  const handleCodPaidToggle = async (order) => {
    if (order.paymentMethod !== 'COD') {
      addToast('Online payments can only be marked paid via verified payment gateway confirmation.', 'error');
      return;
    }
    const res = await api.updateOrderStatus(order._id, { isPaid: !order.isPaid });
    if (res.success) {
      setOrders((prev) => prev.map((o) => (o._id === order._id ? res.data : o)));
      if (selectedOrder?._id === order._id) setSelectedOrder(res.data);
      addToast(`COD payment marked as ${!order.isPaid ? 'Paid' : 'Pending'}`, 'success');
    } else {
      addToast(res.message || 'Failed to update payment status', 'error');
    }
  };

  return (
    <div className="admin-card">
      <h2 style={{ margin: '0 0 18px', fontSize: '1.1rem' }}>Order Management</h2>

      {/* Filters */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px', marginBottom: '18px' }}>
        <div style={{ position: 'relative' }}>
          <Search size={15} style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', color: '#B3A898' }} />
          <input
            className="admin-input"
            style={{ paddingLeft: '34px' }}
            placeholder="Search name, email, order ID..."
            value={keyword}
            onChange={(e) => { setKeyword(e.target.value); setPage(1); }}
          />
        </div>
        <select
          className="admin-select"
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
        >
          <option value="">All Statuses</option>
          {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <input
          type="date"
          className="admin-input"
          value={startDate}
          onChange={(e) => { setStartDate(e.target.value); setPage(1); }}
          title="From date"
        />
        <input
          type="date"
          className="admin-input"
          value={endDate}
          onChange={(e) => { setEndDate(e.target.value); setPage(1); }}
          title="To date"
        />
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: '#B3A898' }}>Loading orders...</div>
      ) : orders.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '40px', color: '#B3A898' }}>No orders match your filters.</div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Payment</th>
                <th>Total</th>
                <th>Status</th>
                <th>Date</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order._id}>
                  <td style={{ color: '#C5A059', fontFamily: 'monospace' }}>#{order._id.slice(-6).toUpperCase()}</td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{order.user?.name || order.guestInfo?.fullName || 'Guest'}</div>
                    <div style={{ fontSize: '0.75rem', color: '#B3A898' }}>{order.user?.email || order.guestInfo?.email || '—'}</div>
                  </td>
                  <td>
                    <div style={{ fontSize: '0.8rem', fontWeight: 600 }}>{order.paymentMethod}</div>
                    <button
                      onClick={() => handleCodPaidToggle(order)}
                      style={{
                        marginTop: '3px',
                        padding: '2px 8px',
                        borderRadius: '20px',
                        border: 'none',
                        fontSize: '0.7rem',
                        fontWeight: 600,
                        cursor: order.paymentMethod === 'COD' ? 'pointer' : 'not-allowed',
                        background: order.isPaid ? '#10B98122' : '#F59E0B22',
                        color: order.isPaid ? '#10B981' : '#F59E0B',
                      }}
                      title={order.paymentMethod === 'COD' ? 'Toggle COD payment' : 'Requires gateway verification'}
                    >
                      {order.isPaid ? 'Paid' : order.paymentMethod === 'COD' ? 'COD Pending' : 'Unverified'}
                    </button>
                  </td>
                  <td style={{ color: '#10B981', fontWeight: 700 }}>{formatPrice(order.totalPrice)}</td>
                  <td>
                    <select
                      className="admin-select"
                      style={{ padding: '5px 8px', fontSize: '0.78rem', width: 'auto' }}
                      value={order.orderStatus}
                      onChange={(e) => handleStatusChange(order._id, e.target.value)}
                    >
                      {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  <td style={{ color: '#B3A898', fontSize: '0.78rem', whiteSpace: 'nowrap' }}>{formatDate(order.createdAt)}</td>
                  <td>
                    <button
                      onClick={() => setSelectedOrder(order)}
                      className="admin-btn-ghost"
                      style={{ padding: '5px 10px', fontSize: '0.76rem' }}
                    >
                      <Eye size={13} /> View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <PaginationBar page={pagination.page} pages={pagination.pages} total={pagination.total} onPageChange={setPage} />

      {/* Order Details Modal */}
      {selectedOrder && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.82)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '16px' }}>
          <div style={{ background: '#1A120B', border: '1px solid #C5A059', borderRadius: '14px', maxWidth: '640px', width: '100%', padding: '24px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h3 style={{ margin: 0, color: '#C5A059' }}>Order #{selectedOrder._id.slice(-8).toUpperCase()}</h3>
                <span style={{ fontSize: '0.78rem', color: '#B3A898' }}>Placed {formatDate(selectedOrder.createdAt)}</span>
              </div>
              <button onClick={() => setSelectedOrder(null)} style={{ background: 'none', border: 'none', color: '#F9F6F0', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px', marginBottom: '18px' }}>
              <div style={{ background: '#0D0906', padding: '12px', borderRadius: '8px', border: '1px solid #2A1F14' }}>
                <div style={{ fontSize: '0.75rem', color: '#C5A059', fontWeight: 700, marginBottom: '6px' }}>CUSTOMER</div>
                <div style={{ fontWeight: 600 }}>{selectedOrder.user?.name || selectedOrder.guestInfo?.fullName || 'Guest'}</div>
                <div style={{ fontSize: '0.8rem', color: '#B3A898' }}>{selectedOrder.user?.email || selectedOrder.guestInfo?.email || '—'}</div>
                <div style={{ fontSize: '0.8rem', color: '#B3A898' }}>{selectedOrder.shippingAddress?.phone}</div>
              </div>
              <div style={{ background: '#0D0906', padding: '12px', borderRadius: '8px', border: '1px solid #2A1F14' }}>
                <div style={{ fontSize: '0.75rem', color: '#C5A059', fontWeight: 700, marginBottom: '6px' }}>SHIPPING ADDRESS</div>
                <div style={{ fontSize: '0.82rem', color: '#F9F6F0', lineHeight: 1.5 }}>
                  {selectedOrder.shippingAddress?.fullName}<br />
                  {selectedOrder.shippingAddress?.street}<br />
                  {selectedOrder.shippingAddress?.city}, {selectedOrder.shippingAddress?.state} - {selectedOrder.shippingAddress?.pincode}
                </div>
              </div>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <div style={{ fontSize: '0.78rem', color: '#C5A059', fontWeight: 700, marginBottom: '8px' }}>ORDERED ITEMS</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {selectedOrder.orderItems?.map((item, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '12px', background: '#0D0906', padding: '10px', borderRadius: '8px' }}>
                    <img src={item.image} alt={item.name} style={{ width: '44px', height: '54px', objectFit: 'cover', borderRadius: '6px' }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>{item.name}</div>
                      <div style={{ fontSize: '0.76rem', color: '#B3A898' }}>Size: {item.selectedSize} · Qty: {item.quantity}</div>
                    </div>
                    <div style={{ fontWeight: 700, color: '#C5A059' }}>{formatPrice(item.price * item.quantity)}</div>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #2A1F14', paddingTop: '14px', flexWrap: 'wrap', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <StatusBadge status={selectedOrder.orderStatus} />
                <span style={{ fontSize: '0.8rem', color: '#B3A898' }}>
                  {selectedOrder.paymentMethod} ({selectedOrder.isPaid ? 'Paid' : 'Unpaid'})
                </span>
              </div>
              <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#10B981' }}>
                Total: {formatPrice(selectedOrder.totalPrice)}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminOrders;
