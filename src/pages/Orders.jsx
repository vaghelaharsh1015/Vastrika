import React, { useState, useEffect, useCallback } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { ShoppingBag, Sparkles, Clock, CheckCircle, Truck, XCircle, ArrowRight } from 'lucide-react';

const STATUS_STYLE = {
  Placed: { color: '#8B5CF6', bg: 'rgba(139, 92, 246, 0.12)', icon: Clock },
  Processing: { color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.12)', icon: Clock },
  Shipped: { color: '#3B82F6', bg: 'rgba(59, 130, 246, 0.12)', icon: Truck },
  'Out for Delivery': { color: '#0EA5E9', bg: 'rgba(14, 165, 233, 0.12)', icon: Truck },
  Delivered: { color: '#10B981', bg: 'rgba(16, 185, 129, 0.12)', icon: CheckCircle },
  Cancelled: { color: '#EF4444', bg: 'rgba(239, 68, 68, 0.12)', icon: XCircle },
};

const Orders = () => {
  const { isAuthenticated } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getMyOrders();
      if (res.success) {
        setOrders(res.data || []);
      } else {
        setError(res.message || 'Unable to load your orders');
      }
    } catch {
      setError('Cannot connect to server');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      fetchOrders();
    }
  }, [isAuthenticated, fetchOrders]);

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="section-padding container" style={{ maxWidth: '960px', minHeight: '60vh' }}>
      <div style={{ marginBottom: '32px' }}>
        <span className="section-tag">
          <Sparkles size={14} /> YOUR PATRONAGE
        </span>
        <h1 style={{ fontSize: '2.2rem', color: 'var(--maroon-primary)', marginTop: '4px' }}>
          Order History
        </h1>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
          Loading your orders...
        </div>
      ) : error ? (
        <div style={{ textAlign: 'center', padding: '60px 20px' }}>
          <p style={{ color: 'var(--maroon-primary)', marginBottom: '16px' }}>{error}</p>
          <button className="btn btn-primary btn-sm" onClick={fetchOrders}>
            Retry
          </button>
        </div>
      ) : orders.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 20px', background: 'var(--bg-card)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)' }}>
          <ShoppingBag size={42} style={{ color: 'var(--gold-dark)', marginBottom: '14px' }} />
          <h3 style={{ color: 'var(--maroon-primary)', marginBottom: '8px' }}>No Orders Yet</h3>
          <p style={{ color: 'var(--text-muted)', marginBottom: '20px' }}>
            Explore our handcrafted collections to place your first order.
          </p>
          <Link to="/shop" className="btn btn-primary">
            <span>Explore Shop</span>
            <ArrowRight size={16} />
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {orders.map((order) => {
            const st = STATUS_STYLE[order.orderStatus] || STATUS_STYLE.Placed;
            const StatusIcon = st.icon;
            return (
              <div
                key={order._id}
                style={{
                  background: 'var(--bg-card)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-light)',
                  padding: '24px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', paddingBottom: '14px', borderBottom: '1px solid var(--border-light)', marginBottom: '16px' }}>
                  <div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      Order ID: <strong style={{ color: 'var(--maroon-primary)', fontFamily: 'monospace' }}>#{order._id.slice(-8).toUpperCase()}</strong>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      Placed on {new Date(order.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <span
                      style={{
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        padding: '4px 10px',
                        borderRadius: '20px',
                        background: order.isPaid ? 'rgba(16, 185, 129, 0.12)' : 'rgba(245, 158, 11, 0.12)',
                        color: order.isPaid ? '#10B981' : '#B45309',
                      }}
                    >
                      {order.paymentMethod} • {order.isPaid ? 'Paid' : order.paymentMethod === 'COD' ? 'Pay on Delivery' : 'Payment Pending Verification'}
                    </span>

                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        padding: '4px 12px',
                        borderRadius: '20px',
                        background: st.bg,
                        color: st.color,
                      }}
                    >
                      <StatusIcon size={13} /> {order.orderStatus}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '16px' }}>
                  {order.orderItems?.map((item, idx) => (
                    <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                      <img
                        src={item.image}
                        alt={item.name}
                        style={{ width: '56px', height: '68px', objectFit: 'cover', borderRadius: 'var(--radius-sm)' }}
                      />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, color: 'var(--text-dark)', fontSize: '0.95rem' }}>{item.name}</div>
                        <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                          Size: {item.selectedSize} · Qty: {item.quantity}
                        </div>
                      </div>
                      <div style={{ fontWeight: 700, color: 'var(--maroon-primary)' }}>
                        ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                      </div>
                    </div>
                  ))}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', paddingTop: '12px', borderTop: '1px solid var(--border-light)', fontSize: '0.88rem' }}>
                  <div style={{ color: 'var(--text-muted)' }}>
                    Ship to: <strong>{order.shippingAddress?.fullName}</strong>, {order.shippingAddress?.city} - {order.shippingAddress?.pincode}
                  </div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--maroon-primary)' }}>
                    Total: ₹{(order.totalPrice || 0).toLocaleString('en-IN')}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Orders;
