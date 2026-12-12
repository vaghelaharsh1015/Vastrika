import React, { useState, useEffect, useCallback } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { api } from '../services/api';
import '../components/admin/admin.css';
import AdminOverview from '../components/admin/AdminOverview';
import AdminProducts from '../components/admin/AdminProducts';
import AdminOrders from '../components/admin/AdminOrders';
import AdminUsers from '../components/admin/AdminUsers';
import AdminCategories from '../components/admin/AdminCategories';
import AdminInventory from '../components/admin/AdminInventory';
import AdminCoupons from '../components/admin/AdminCoupons';
import { formatDate } from '../components/admin/AdminShared';
import {
  ShieldCheck,
  LayoutDashboard,
  Package,
  ShoppingBag,
  Users,
  Layers,
  AlertTriangle,
  Tag,
  MessageSquare,
  RefreshCw,
  Menu,
  X,
  ExternalLink,
  AlertCircle,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'categories', label: 'Categories', icon: Layers },
  { id: 'inventory', label: 'Inventory', icon: AlertTriangle },
  { id: 'coupons', label: 'Coupons', icon: Tag },
  { id: 'inquiries', label: 'Inquiries', icon: MessageSquare },
];

const Admin = () => {
  const { isAuthenticated, isAdmin, user } = useAuth();
  const { addToast } = useCart();

  const [activeTab, setActiveTab] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [stats, setStats] = useState(null);
  const [categories, setCategories] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchCoreData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsRes, catRes, inqRes] = await Promise.all([
        api.getAdminStats(),
        api.getCategories({ includeInactive: 'true' }),
        api.getAllInquiries(),
      ]);

      if (statsRes.success) {
        setStats(statsRes.data);
      } else {
        setError(statsRes.message || 'Failed to load dashboard data');
      }
      if (catRes.success) setCategories(catRes.data || []);
      if (inqRes.success) setInquiries(inqRes.data || []);
    } catch {
      setError('Cannot connect to backend server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated && isAdmin) {
      fetchCoreData();
    }
  }, [isAuthenticated, isAdmin, fetchCoreData]);

  if (!isAuthenticated || !isAdmin) {
    return <Navigate to="/" replace />;
  }

  const handleInquiryStatusChange = async (inqId, status) => {
    const res = await api.updateInquiryStatus(inqId, status);
    if (res.success) {
      setInquiries((prev) => prev.map((i) => (i._id === inqId ? res.data : i)));
      addToast('Inquiry status updated', 'success');
    } else {
      addToast(res.message || 'Failed to update inquiry', 'error');
    }
  };

  const activeNav = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];

  return (
    <div className="admin-shell">
      <div
        className={`admin-sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      {/* Sidebar Navigation */}
      <aside className={`admin-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 8px 20px', borderBottom: '1px solid #2A1F14', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ background: 'rgba(197,160,89,0.18)', borderRadius: '10px', padding: '8px' }}>
              <ShieldCheck size={20} style={{ color: '#C5A059' }} />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.98rem', color: '#F9F6F0', letterSpacing: '1px' }}>VASTRIKA</div>
              <div style={{ fontSize: '0.68rem', color: '#C5A059', letterSpacing: '1.5px' }}>ADMIN PANEL</div>
            </div>
          </div>
          <button
            className="admin-mobile-toggle"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: '6px', flex: 1 }}>
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                onClick={() => {
                  setActiveTab(id);
                  setSidebarOpen(false);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px 12px',
                  borderRadius: '9px',
                  border: active ? '1px solid rgba(197,160,89,0.45)' : '1px solid transparent',
                  background: active ? 'rgba(197,160,89,0.15)' : 'transparent',
                  color: active ? '#C5A059' : '#B3A898',
                  fontWeight: active ? 700 : 500,
                  fontSize: '0.88rem',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <Icon size={17} />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <div style={{ borderTop: '1px solid #2A1F14', paddingTop: '14px', marginTop: '14px' }}>
          <Link
            to="/shop"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              color: '#B3A898',
              textDecoration: 'none',
              fontSize: '0.82rem',
              padding: '8px 10px',
              borderRadius: '8px',
              background: '#1A120B',
            }}
          >
            <span>View Storefront</span>
            <ExternalLink size={14} />
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <div className="admin-main">
        {/* Top Navigation Bar */}
        <header className="admin-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              className="admin-mobile-toggle"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={18} />
            </button>
            <div>
              <h1 style={{ margin: 0, fontSize: '1.15rem', color: '#F9F6F0' }}>{activeNav.label}</h1>
              <span style={{ fontSize: '0.75rem', color: '#B3A898' }}>
                Signed in as <strong style={{ color: '#C5A059' }}>{user?.name}</strong>
              </span>
            </div>
          </div>

          <button className="admin-btn-ghost" onClick={fetchCoreData} disabled={loading}>
            <RefreshCw size={15} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
            <span>{loading ? 'Syncing...' : 'Refresh'}</span>
          </button>
        </header>

        <div className="admin-content">
          {error && (
            <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '12px', padding: '14px 18px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <AlertCircle size={18} style={{ color: '#EF4444' }} />
              <span style={{ color: '#FCA5A5', fontSize: '0.86rem' }}>{error}</span>
            </div>
          )}

          {activeTab === 'overview' && (
            loading && !stats ? (
              <div style={{ textAlign: 'center', padding: '60px', color: '#B3A898' }}>Loading dashboard analytics...</div>
            ) : (
              <AdminOverview stats={stats} onNavigate={setActiveTab} />
            )
          )}

          {activeTab === 'products' && (
            <AdminProducts categories={categories} onStatsChange={fetchCoreData} />
          )}

          {activeTab === 'orders' && (
            <AdminOrders onStatsChange={fetchCoreData} />
          )}

          {activeTab === 'users' && (
            <AdminUsers onStatsChange={fetchCoreData} />
          )}

          {activeTab === 'categories' && (
            <AdminCategories categories={categories} onRefresh={fetchCoreData} />
          )}

          {activeTab === 'inventory' && (
            <AdminInventory onStatsChange={fetchCoreData} />
          )}

          {activeTab === 'coupons' && <AdminCoupons />}

          {activeTab === 'inquiries' && (
            <div className="admin-card">
              <h2 style={{ margin: '0 0 18px', fontSize: '1.1rem' }}>Customer Inquiries</h2>
              {inquiries.length === 0 ? (
                <p style={{ color: '#B3A898' }}>No inquiries yet.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {inquiries.map((inq) => (
                    <div key={inq._id} style={{ background: '#0D0906', border: '1px solid #2A1F14', borderRadius: '10px', padding: '16px', display: 'flex', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, color: '#F9F6F0' }}>
                          {inq.name} <span style={{ color: '#B3A898', fontWeight: 400, fontSize: '0.8rem' }}>({inq.email})</span>
                        </div>
                        <div style={{ color: '#C5A059', fontSize: '0.82rem', margin: '4px 0' }}>{inq.subject}</div>
                        <div style={{ color: '#B3A898', fontSize: '0.84rem' }}>{inq.message}</div>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
                        <select
                          className="admin-select"
                          style={{ width: 'auto', padding: '5px 10px', fontSize: '0.8rem' }}
                          value={inq.status}
                          onChange={(e) => handleInquiryStatusChange(inq._id, e.target.value)}
                        >
                          {['New', 'In Progress', 'Resolved', 'Archived'].map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                        <span style={{ fontSize: '0.75rem', color: '#B3A898' }}>{formatDate(inq.createdAt)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
};

export default Admin;
