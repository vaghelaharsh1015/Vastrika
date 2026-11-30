import React, { useState, useEffect, useCallback } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import {
  ShieldCheck,
  TrendingUp,
  ShoppingBag,
  Users,
  Package,
  MessageSquare,
  IndianRupee,
  RefreshCw,
  CheckCircle,
  Clock,
  XCircle,
  Truck,
  Star,
  ArrowRight,
  BarChart2,
  AlertCircle,
} from 'lucide-react';

// ── Stat Card Component ─────────────────────────────────────────
const StatCard = ({ icon: Icon, label, value, color, sub }) => (
  <div
    style={{
      background: 'linear-gradient(135deg, #1A120B 0%, #231810 100%)',
      border: `1px solid ${color}33`,
      borderRadius: '16px',
      padding: '24px',
      display: 'flex',
      flexDirection: 'column',
      gap: '12px',
      position: 'relative',
      overflow: 'hidden',
    }}
  >
    {/* Glow */}
    <div
      style={{
        position: 'absolute',
        top: '-30px',
        right: '-30px',
        width: '100px',
        height: '100px',
        borderRadius: '50%',
        background: `${color}18`,
        filter: 'blur(20px)',
      }}
    />
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <div
        style={{
          background: `${color}22`,
          borderRadius: '12px',
          padding: '10px',
          display: 'inline-flex',
        }}
      >
        <Icon size={22} style={{ color }} />
      </div>
    </div>
    <div>
      <div style={{ fontSize: '1.9rem', fontWeight: 700, color: '#F9F6F0', letterSpacing: '-0.5px' }}>
        {value}
      </div>
      <div style={{ fontSize: '0.82rem', color: '#B3A898', marginTop: '2px' }}>{label}</div>
      {sub && <div style={{ fontSize: '0.75rem', color: color, marginTop: '4px' }}>{sub}</div>}
    </div>
  </div>
);

// ── Order Status Badge ──────────────────────────────────────────
const StatusBadge = ({ status }) => {
  const map = {
    Processing:  { color: '#F59E0B', bg: '#F59E0B22', icon: Clock },
    Shipped:     { color: '#3B82F6', bg: '#3B82F622', icon: Truck },
    Delivered:   { color: '#10B981', bg: '#10B98122', icon: CheckCircle },
    Cancelled:   { color: '#EF4444', bg: '#EF444422', icon: XCircle },
    Pending:     { color: '#8B5CF6', bg: '#8B5CF622', icon: Clock },
  };
  const cfg = map[status] || { color: '#B3A898', bg: '#B3A89822', icon: Clock };
  const Icon = cfg.icon;
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        fontSize: '0.72rem',
        fontWeight: 600,
        background: cfg.bg,
        color: cfg.color,
        padding: '3px 8px',
        borderRadius: '20px',
      }}
    >
      <Icon size={11} /> {status}
    </span>
  );
};

// ── Main Admin Page ─────────────────────────────────────────────
const Admin = () => {
  const { isAuthenticated, isAdmin, user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastRefresh, setLastRefresh] = useState(new Date());

  // ✅ ALL hooks must be called BEFORE any conditional return (React Rules of Hooks)
  const fetchStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getAdminStats();
      if (res.success) {
        setStats(res.data);
        setLastRefresh(new Date());
      } else {
        setError(res.message || 'Failed to load dashboard data');
      }
    } catch (err) {
      setError('Cannot connect to backend. Make sure server is running on port 5000.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Only fetch if admin — hook is always called, but logic is inside
    if (isAuthenticated && isAdmin) {
      fetchStats();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ✅ Redirects AFTER all hooks — React Rules of Hooks compliant
  // Non-logged-in user → redirect to home (login modal will open)
  if (!isAuthenticated) return <Navigate to="/" replace />;
  // Logged-in but NOT admin → redirect to home
  if (!isAdmin) return <Navigate to="/" replace />;

  const formatPrice = (n) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n || 0);

  const formatDate = (d) =>
    new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  return (
    <div style={{ minHeight: '100vh', background: '#0D0906', color: '#F9F6F0', padding: '32px 24px' }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>

        {/* ── Header ─────────────────────────────────────── */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '36px', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
              <div style={{ background: 'rgba(197,160,89,0.15)', borderRadius: '10px', padding: '8px' }}>
                <ShieldCheck size={22} style={{ color: '#C5A059' }} />
              </div>
              <span style={{ fontSize: '0.78rem', color: '#C5A059', fontWeight: 600, letterSpacing: '2px', textTransform: 'uppercase' }}>
                Admin Dashboard
              </span>
            </div>
            <h1 style={{ fontSize: '2rem', fontWeight: 700, color: '#F9F6F0', margin: 0 }}>
              👑 Vastrika Control Panel
            </h1>
            <p style={{ color: '#B3A898', margin: '6px 0 0', fontSize: '0.88rem' }}>
              Welcome back, <strong style={{ color: '#C5A059' }}>{user?.name}</strong> — here's your store overview.
            </p>
          </div>

          <button
            onClick={fetchStats}
            disabled={loading}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              background: 'rgba(197,160,89,0.12)',
              border: '1px solid rgba(197,160,89,0.3)',
              color: '#C5A059',
              padding: '10px 18px',
              borderRadius: '10px',
              cursor: loading ? 'not-allowed' : 'pointer',
              fontSize: '0.85rem',
              fontWeight: 600,
              transition: 'all 0.2s',
              opacity: loading ? 0.6 : 1,
            }}
          >
            <RefreshCw size={15} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
            {loading ? 'Loading...' : 'Refresh'}
          </button>
        </div>

        {/* ── Error State ─────────────────────────────────── */}
        {error && (
          <div style={{
            background: 'rgba(239,68,68,0.1)',
            border: '1px solid rgba(239,68,68,0.3)',
            borderRadius: '12px',
            padding: '16px 20px',
            marginBottom: '24px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
          }}>
            <AlertCircle size={20} style={{ color: '#EF4444', flexShrink: 0 }} />
            <div>
              <div style={{ color: '#EF4444', fontWeight: 600, fontSize: '0.9rem' }}>Backend Connection Error</div>
              <div style={{ color: '#B3A898', fontSize: '0.82rem', marginTop: '2px' }}>{error}</div>
            </div>
          </div>
        )}

        {/* ── Loading State ───────────────────────────────── */}
        {loading && !stats && (
          <div style={{ textAlign: 'center', padding: '80px 20px' }}>
            <div style={{ fontSize: '3rem', marginBottom: '16px' }}>⏳</div>
            <div style={{ color: '#B3A898', fontSize: '1rem' }}>Loading dashboard data...</div>
          </div>
        )}

        {/* ── Dashboard Content ───────────────────────────── */}
        {stats && (
          <>
            {/* Stat Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '32px' }}>
              <StatCard
                icon={IndianRupee}
                label="Total Revenue"
                value={formatPrice(stats.totalRevenue)}
                color="#C5A059"
                sub="All time earnings"
              />
              <StatCard
                icon={ShoppingBag}
                label="Total Orders"
                value={stats.totalOrders?.toLocaleString('en-IN') || '0'}
                color="#3B82F6"
                sub="All orders placed"
              />
              <StatCard
                icon={Package}
                label="Products"
                value={stats.totalProducts?.toLocaleString('en-IN') || '0'}
                color="#10B981"
                sub="In catalogue"
              />
              <StatCard
                icon={Users}
                label="Customers"
                value={stats.totalUsers?.toLocaleString('en-IN') || '0'}
                color="#8B5CF6"
                sub="Registered users"
              />
              <StatCard
                icon={MessageSquare}
                label="Inquiries"
                value={stats.totalInquiries?.toLocaleString('en-IN') || '0'}
                color="#F59E0B"
                sub="Contact messages"
              />
            </div>

            {/* Middle Row: Order Status + Category Breakdown */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px', marginBottom: '24px' }}>

              {/* Order Status Breakdown */}
              <div style={{ background: 'linear-gradient(135deg, #1A120B, #231810)', border: '1px solid #2A1F14', borderRadius: '16px', padding: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px' }}>
                  <BarChart2 size={18} style={{ color: '#C5A059' }} />
                  <h2 style={{ fontSize: '1rem', fontWeight: 700, color: '#F9F6F0', margin: 0 }}>Order Status</h2>
                </div>
                {stats.orderStatusStats?.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {stats.orderStatusStats.map((s) => {
                      const total = stats.orderStatusStats.reduce((a, b) => a + b.count, 0);
                      const pct = total > 0 ? Math.round((s.count / total) * 100) : 0;
                      const colors = { Processing: '#F59E0B', Shipped: '#3B82F6', Delivered: '#10B981', Cancelled: '#EF4444', Pending: '#8B5CF6' };
                      const c = colors[s._id] || '#C5A059';
                      return (
                        <div key={s._id}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '4px' }}>
                            <span style={{ color: '#B3A898' }}>{s._id}</span>
                            <span style={{ color: c, fontWeight: 600 }}>{s.count} ({pct}%)</span>
                          </div>
                          <div style={{ background: '#2A1F14', borderRadius: '99px', height: '6px' }}>
                            <div style={{ width: `${pct}%`, background: c, borderRadius: '99px', height: '100%', transition: 'width 0.5s ease' }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p style={{ color: '#B3A898', fontSize: '0.85rem' }}>No orders yet.</p>
                )}
              </div>

              {/* Category Breakdown */}
              <div style={{ background: 'linear-gradient(135deg, #1A120B, #231810)', border: '1px solid #2A1F14', borderRadius: '16px', padding: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px' }}>
                  <TrendingUp size={18} style={{ color: '#C5A059' }} />
                  <h2 style={{ fontSize: '1rem', fontWeight: 700, color: '#F9F6F0', margin: 0 }}>Product Categories</h2>
                </div>
                {stats.categoryStats?.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {stats.categoryStats.map((c, i) => {
                      const catColors = ['#C5A059', '#10B981', '#8B5CF6', '#F59E0B', '#3B82F6'];
                      const color = catColors[i % catColors.length];
                      const total = stats.categoryStats.reduce((a, b) => a + b.count, 0);
                      const pct = total > 0 ? Math.round((c.count / total) * 100) : 0;
                      return (
                        <div key={c._id}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '4px' }}>
                            <span style={{ color: '#B3A898' }}>{c._id}</span>
                            <span style={{ color, fontWeight: 600 }}>{c.count} items ({pct}%)</span>
                          </div>
                          <div style={{ background: '#2A1F14', borderRadius: '99px', height: '6px' }}>
                            <div style={{ width: `${pct}%`, background: color, borderRadius: '99px', height: '100%', transition: 'width 0.5s ease' }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p style={{ color: '#B3A898', fontSize: '0.85rem' }}>No products in DB.</p>
                )}
              </div>
            </div>

            {/* Recent Orders */}
            <div style={{ background: 'linear-gradient(135deg, #1A120B, #231810)', border: '1px solid #2A1F14', borderRadius: '16px', padding: '24px', marginBottom: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <ShoppingBag size={18} style={{ color: '#3B82F6' }} />
                  <h2 style={{ fontSize: '1rem', fontWeight: 700, color: '#F9F6F0', margin: 0 }}>Recent Orders</h2>
                </div>
                <span style={{ fontSize: '0.75rem', color: '#B3A898' }}>Latest 5</span>
              </div>

              {stats.recentOrders?.length > 0 ? (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid #2A1F14' }}>
                        {['Order ID', 'Customer', 'Email', 'Amount', 'Status', 'Date'].map((h) => (
                          <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: '#B3A898', fontWeight: 600, whiteSpace: 'nowrap' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {stats.recentOrders.map((order) => (
                        <tr key={order._id} style={{ borderBottom: '1px solid #1A120B' }}>
                          <td style={{ padding: '12px 12px', color: '#C5A059', fontFamily: 'monospace', fontSize: '0.78rem' }}>
                            #{order._id?.slice(-6).toUpperCase()}
                          </td>
                          <td style={{ padding: '12px 12px', color: '#F9F6F0', fontWeight: 500 }}>
                            {order.user?.name || 'Guest'}
                          </td>
                          <td style={{ padding: '12px 12px', color: '#B3A898', fontSize: '0.78rem' }}>
                            {order.user?.email || '—'}
                          </td>
                          <td style={{ padding: '12px 12px', color: '#10B981', fontWeight: 600 }}>
                            {formatPrice(order.totalPrice)}
                          </td>
                          <td style={{ padding: '12px 12px' }}>
                            <StatusBadge status={order.orderStatus} />
                          </td>
                          <td style={{ padding: '12px 12px', color: '#B3A898', whiteSpace: 'nowrap', fontSize: '0.78rem' }}>
                            {formatDate(order.createdAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '32px', color: '#B3A898' }}>
                  <ShoppingBag size={36} style={{ opacity: 0.3, marginBottom: '8px' }} />
                  <p style={{ margin: 0 }}>No orders placed yet.</p>
                </div>
              )}
            </div>

            {/* Recent Inquiries */}
            <div style={{ background: 'linear-gradient(135deg, #1A120B, #231810)', border: '1px solid #2A1F14', borderRadius: '16px', padding: '24px', marginBottom: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px' }}>
                <MessageSquare size={18} style={{ color: '#F59E0B' }} />
                <h2 style={{ fontSize: '1rem', fontWeight: 700, color: '#F9F6F0', margin: 0 }}>Recent Contact Inquiries</h2>
              </div>

              {stats.recentInquiries?.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {stats.recentInquiries.map((inq) => (
                    <div
                      key={inq._id}
                      style={{
                        background: '#0D0906',
                        border: '1px solid #2A1F14',
                        borderRadius: '10px',
                        padding: '14px 16px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: '12px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                          <span style={{ color: '#F9F6F0', fontWeight: 600, fontSize: '0.88rem' }}>{inq.name}</span>
                          <span style={{ color: '#B3A898', fontSize: '0.75rem' }}>·</span>
                          <span style={{ color: '#B3A898', fontSize: '0.75rem' }}>{inq.email}</span>
                        </div>
                        <div style={{ color: '#C5A059', fontSize: '0.8rem', fontWeight: 600, marginBottom: '4px' }}>{inq.subject}</div>
                        <div style={{ color: '#B3A898', fontSize: '0.8rem', lineHeight: 1.5, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                          {inq.message}
                        </div>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px', flexShrink: 0 }}>
                        <span style={{
                          fontSize: '0.72rem',
                          fontWeight: 600,
                          padding: '3px 8px',
                          borderRadius: '20px',
                          background: inq.status === 'New' ? 'rgba(197,160,89,0.15)' : 'rgba(16,185,129,0.15)',
                          color: inq.status === 'New' ? '#C5A059' : '#10B981',
                        }}>
                          {inq.status}
                        </span>
                        <span style={{ color: '#B3A898', fontSize: '0.75rem' }}>{formatDate(inq.createdAt)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '32px', color: '#B3A898' }}>
                  <MessageSquare size={36} style={{ opacity: 0.3, marginBottom: '8px' }} />
                  <p style={{ margin: 0 }}>No inquiries yet.</p>
                </div>
              )}
            </div>

            {/* Quick Links */}
            <div style={{ background: 'linear-gradient(135deg, #1A120B, #231810)', border: '1px solid #2A1F14', borderRadius: '16px', padding: '24px' }}>
              <h2 style={{ fontSize: '1rem', fontWeight: 700, color: '#F9F6F0', margin: '0 0 16px' }}>Quick Links</h2>
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                {[
                  { to: '/shop', label: '🛍️ View Shop', color: '#3B82F6' },
                  { to: '/contact', label: '📬 Contact Page', color: '#F59E0B' },
                  { to: '/', label: '🏠 Homepage', color: '#10B981' },
                ].map(({ to, label, color }) => (
                  <Link
                    key={to}
                    to={to}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      background: `${color}15`,
                      border: `1px solid ${color}33`,
                      color,
                      padding: '8px 16px',
                      borderRadius: '8px',
                      textDecoration: 'none',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      transition: 'background 0.2s',
                    }}
                  >
                    {label} <ArrowRight size={14} />
                  </Link>
                ))}
              </div>
            </div>

            {/* Last refreshed */}
            <p style={{ textAlign: 'center', color: '#5A4A3A', fontSize: '0.75rem', marginTop: '20px' }}>
              Last refreshed: {lastRefresh.toLocaleTimeString('en-IN')}
            </p>
          </>
        )}
      </div>

      {/* Spin animation */}
      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
};

export default Admin;
