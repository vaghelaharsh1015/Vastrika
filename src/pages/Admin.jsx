import React, { useState, useEffect, useCallback } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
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
  ArrowRight,
  BarChart2,
  AlertCircle,
  Plus,
  Trash2,
  Edit3,
  X,
} from 'lucide-react';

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
      <div style={{ background: `${color}22`, borderRadius: '12px', padding: '10px', display: 'inline-flex' }}>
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

const StatusBadge = ({ status }) => {
  const map = {
    Placed: { color: '#8B5CF6', bg: '#8B5CF622', icon: Clock },
    Processing: { color: '#F59E0B', bg: '#F59E0B22', icon: Clock },
    Shipped: { color: '#3B82F6', bg: '#3B82F622', icon: Truck },
    'Out for Delivery': { color: '#0EA5E9', bg: '#0EA5E922', icon: Truck },
    Delivered: { color: '#10B981', bg: '#10B98122', icon: CheckCircle },
    Cancelled: { color: '#EF4444', bg: '#EF444422', icon: XCircle },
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

const EMPTY_PRODUCT = {
  name: '',
  category: 'Women',
  subCategory: 'Traditional Wear',
  price: '',
  originalPrice: '',
  discount: 0,
  stockQuantity: 25,
  image: '',
  description: '',
  fabric: 'Pure Silk / Handloom',
  sizes: 'S, M, L, XL',
  isFeatured: false,
  isNewArrival: true,
  isBestSeller: false,
};

const Admin = () => {
  const { isAuthenticated, isAdmin, user } = useAuth();
  const { addToast } = useCart();

  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [users, setUsers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastRefresh, setLastRefresh] = useState(new Date());

  // Product modal state
  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProductId, setEditingProductId] = useState(null);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);
  const [savingProduct, setSavingProduct] = useState(false);

  const fetchAllData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsRes, ordersRes, prodRes, inqRes, usersRes] = await Promise.all([
        api.getAdminStats(),
        api.getAllOrders(),
        api.getProducts({ limit: 100 }),
        api.getAllInquiries(),
        api.getAllUsers(),
      ]);

      if (statsRes.success) {
        setStats(statsRes.data);
      } else {
        setError(statsRes.message || 'Failed to load dashboard data');
      }
      if (ordersRes.success) setOrders(ordersRes.data || []);
      if (prodRes.success) setProducts(prodRes.data || []);
      if (inqRes.success) setInquiries(inqRes.data || []);
      if (usersRes.success) setUsers(usersRes.data || []);

      setLastRefresh(new Date());
    } catch {
      setError('Cannot connect to backend. Make sure server is running.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated && isAdmin) {
      fetchAllData();
    }
  }, [isAuthenticated, isAdmin, fetchAllData]);

  if (!isAuthenticated) return <Navigate to="/" replace />;
  if (!isAdmin) return <Navigate to="/" replace />;

  const formatPrice = (n) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n || 0);

  const formatDate = (d) =>
    new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  const handleOrderStatusChange = async (orderId, orderStatus) => {
    const res = await api.updateOrderStatus(orderId, { orderStatus });
    if (res.success) {
      setOrders((prev) => prev.map((o) => (o._id === orderId ? res.data : o)));
      addToast('Order status updated', 'success');
    } else {
      addToast(res.message || 'Failed to update order', 'error');
    }
  };

  const handleTogglePaid = async (orderId, currentPaid) => {
    const res = await api.updateOrderStatus(orderId, { isPaid: !currentPaid });
    if (res.success) {
      setOrders((prev) => prev.map((o) => (o._id === orderId ? res.data : o)));
      addToast(`Order marked as ${!currentPaid ? 'Paid' : 'Unpaid'}`, 'success');
    } else {
      addToast(res.message || 'Failed to update payment status', 'error');
    }
  };

  const handleInquiryStatusChange = async (inqId, status) => {
    const res = await api.updateInquiryStatus(inqId, status);
    if (res.success) {
      setInquiries((prev) => prev.map((i) => (i._id === inqId ? res.data : i)));
      addToast('Inquiry status updated', 'success');
    } else {
      addToast(res.message || 'Failed to update inquiry', 'error');
    }
  };

  const openCreateProduct = () => {
    setEditingProductId(null);
    setProductForm(EMPTY_PRODUCT);
    setShowProductForm(true);
  };

  const openEditProduct = (p) => {
    setEditingProductId(p._id);
    setProductForm({
      name: p.name || '',
      category: p.category || 'Women',
      subCategory: p.subCategory || '',
      price: p.price || '',
      originalPrice: p.originalPrice || p.price || '',
      discount: p.discount || 0,
      stockQuantity: p.stockQuantity ?? 25,
      image: p.image || p.images?.[0] || '',
      description: p.description || '',
      fabric: p.fabric || '',
      sizes: Array.isArray(p.sizes) ? p.sizes.join(', ') : 'S, M, L, XL',
      isFeatured: Boolean(p.isFeatured),
      isNewArrival: Boolean(p.isNewArrival ?? p.isNew),
      isBestSeller: Boolean(p.isBestSeller),
    });
    setShowProductForm(true);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setSavingProduct(true);
    const payload = {
      ...productForm,
      price: Number(productForm.price),
      originalPrice: Number(productForm.originalPrice || productForm.price),
      discount: Number(productForm.discount || 0),
      stockQuantity: Number(productForm.stockQuantity || 0),
      inStock: Number(productForm.stockQuantity || 0) > 0,
      gallery: productForm.image ? [productForm.image] : [],
      sizes: String(productForm.sizes || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    };

    try {
      const res = editingProductId
        ? await api.updateProduct(editingProductId, payload)
        : await api.createProduct(payload);

      if (res.success) {
        addToast(editingProductId ? 'Product updated' : 'Product created', 'success');
        setShowProductForm(false);
        fetchAllData();
      } else {
        addToast(res.message || 'Failed to save product', 'error');
      }
    } catch {
      addToast('Error saving product', 'error');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (id, name) => {
    if (!window.confirm(`Delete "${name}" from catalog?`)) return;
    const res = await api.deleteProduct(id);
    if (res.success) {
      setProducts((prev) => prev.filter((p) => p._id !== id));
      addToast('Product removed', 'info');
    } else {
      addToast(res.message || 'Failed to delete product', 'error');
    }
  };

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'orders', label: `Orders (${orders.length})` },
    { id: 'products', label: `Products (${products.length})` },
    { id: 'inquiries', label: `Inquiries (${inquiries.length})` },
    { id: 'users', label: `Users (${users.length})` },
  ];

  return (
    <div style={{ minHeight: '100vh', background: '#0D0906', color: '#F9F6F0', padding: '32px 24px' }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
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
              Welcome back, <strong style={{ color: '#C5A059' }}>{user?.name}</strong> — manage your store.
            </p>
          </div>

          <button
            onClick={fetchAllData}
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
              opacity: loading ? 0.6 : 1,
            }}
          >
            <RefreshCw size={15} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
            {loading ? 'Loading...' : 'Refresh'}
          </button>
        </div>

        {/* Navigation Tabs */}
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '28px', borderBottom: '1px solid #2A1F14', paddingBottom: '12px' }}>
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              style={{
                padding: '8px 16px',
                borderRadius: '8px',
                fontSize: '0.85rem',
                fontWeight: 600,
                cursor: 'pointer',
                border: activeTab === t.id ? '1px solid #C5A059' : '1px solid #2A1F14',
                background: activeTab === t.id ? 'rgba(197,160,89,0.18)' : '#1A120B',
                color: activeTab === t.id ? '#C5A059' : '#B3A898',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Error State */}
        {error && (
          <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '12px', padding: '16px 20px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <AlertCircle size={20} style={{ color: '#EF4444', flexShrink: 0 }} />
            <div>
              <div style={{ color: '#EF4444', fontWeight: 600, fontSize: '0.9rem' }}>Backend Connection Error</div>
              <div style={{ color: '#B3A898', fontSize: '0.82rem', marginTop: '2px' }}>{error}</div>
            </div>
          </div>
        )}

        {/* Loading State */}
        {loading && !stats && (
          <div style={{ textAlign: 'center', padding: '80px 20px' }}>
            <div style={{ color: '#B3A898', fontSize: '1rem' }}>Loading dashboard data...</div>
          </div>
        )}

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && stats && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '32px' }}>
              <StatCard icon={IndianRupee} label="Total Revenue" value={formatPrice(stats.totalRevenue)} color="#C5A059" sub="All time earnings" />
              <StatCard icon={ShoppingBag} label="Total Orders" value={stats.totalOrders?.toLocaleString('en-IN') || '0'} color="#3B82F6" sub="All orders placed" />
              <StatCard icon={Package} label="Products" value={stats.totalProducts?.toLocaleString('en-IN') || '0'} color="#10B981" sub="In catalogue" />
              <StatCard icon={Users} label="Customers" value={stats.totalUsers?.toLocaleString('en-IN') || '0'} color="#8B5CF6" sub="Registered users" />
              <StatCard icon={MessageSquare} label="Inquiries" value={stats.totalInquiries?.toLocaleString('en-IN') || '0'} color="#F59E0B" sub="Contact messages" />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px', marginBottom: '24px' }}>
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
                      const colors = { Placed: '#8B5CF6', Processing: '#F59E0B', Shipped: '#3B82F6', Delivered: '#10B981', Cancelled: '#EF4444' };
                      const c = colors[s._id] || '#C5A059';
                      return (
                        <div key={s._id}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '4px' }}>
                            <span style={{ color: '#B3A898' }}>{s._id}</span>
                            <span style={{ color: c, fontWeight: 600 }}>{s.count} ({pct}%)</span>
                          </div>
                          <div style={{ background: '#2A1F14', borderRadius: '99px', height: '6px' }}>
                            <div style={{ width: `${pct}%`, background: c, borderRadius: '99px', height: '100%' }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p style={{ color: '#B3A898', fontSize: '0.85rem' }}>No orders yet.</p>
                )}
              </div>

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
                            <div style={{ width: `${pct}%`, background: color, borderRadius: '99px', height: '100%' }} />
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
                    }}
                  >
                    {label} <ArrowRight size={14} />
                  </Link>
                ))}
              </div>
            </div>
          </>
        )}

        {/* ORDERS TAB */}
        {activeTab === 'orders' && (
          <div style={{ background: 'linear-gradient(135deg, #1A120B, #231810)', border: '1px solid #2A1F14', borderRadius: '16px', padding: '24px' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#F9F6F0', margin: '0 0 20px' }}>Manage Orders</h2>
            {orders.length === 0 ? (
              <p style={{ color: '#B3A898' }}>No orders placed yet.</p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #2A1F14' }}>
                      {['Order ID', 'Customer', 'Method', 'Paid', 'Total', 'Status', 'Date'].map((h) => (
                        <th key={h} style={{ padding: '10px 12px', textAlign: 'left', color: '#B3A898', whiteSpace: 'nowrap' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order) => (
                      <tr key={order._id} style={{ borderBottom: '1px solid #231810' }}>
                        <td style={{ padding: '12px', color: '#C5A059', fontFamily: 'monospace' }}>
                          #{order._id?.slice(-6).toUpperCase()}
                        </td>
                        <td style={{ padding: '12px' }}>
                          <div style={{ color: '#F9F6F0', fontWeight: 600 }}>{order.user?.name || order.guestInfo?.fullName || 'Guest'}</div>
                          <div style={{ color: '#B3A898', fontSize: '0.75rem' }}>{order.user?.email || order.guestInfo?.email || '—'}</div>
                        </td>
                        <td style={{ padding: '12px', color: '#B3A898' }}>{order.paymentMethod}</td>
                        <td style={{ padding: '12px' }}>
                          <button
                            onClick={() => handleTogglePaid(order._id, order.isPaid)}
                            style={{
                              padding: '4px 10px',
                              borderRadius: '20px',
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                              border: 'none',
                              background: order.isPaid ? '#10B98122' : '#F59E0B22',
                              color: order.isPaid ? '#10B981' : '#F59E0B',
                            }}
                          >
                            {order.isPaid ? 'Paid' : 'Pending'}
                          </button>
                        </td>
                        <td style={{ padding: '12px', color: '#10B981', fontWeight: 600 }}>
                          {formatPrice(order.totalPrice)}
                        </td>
                        <td style={{ padding: '12px' }}>
                          <select
                            value={order.orderStatus}
                            onChange={(e) => handleOrderStatusChange(order._id, e.target.value)}
                            style={{ background: '#0D0906', color: '#F9F6F0', border: '1px solid #3A2C1E', borderRadius: '6px', padding: '5px 8px', fontSize: '0.8rem' }}
                          >
                            {['Placed', 'Processing', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled'].map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        </td>
                        <td style={{ padding: '12px', color: '#B3A898', whiteSpace: 'nowrap', fontSize: '0.78rem' }}>
                          {formatDate(order.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* PRODUCTS TAB */}
        {activeTab === 'products' && (
          <div style={{ background: 'linear-gradient(135deg, #1A120B, #231810)', border: '1px solid #2A1F14', borderRadius: '16px', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#F9F6F0', margin: 0 }}>Product Catalog</h2>
              <button
                onClick={openCreateProduct}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: '#C5A059',
                  color: '#1A120B',
                  padding: '8px 16px',
                  borderRadius: '8px',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                <Plus size={16} /> Add Product
              </button>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #2A1F14' }}>
                    {['Product', 'Category', 'Price', 'Stock', 'Actions'].map((h) => (
                      <th key={h} style={{ padding: '10px 12px', textAlign: 'left', color: '#B3A898' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p._id} style={{ borderBottom: '1px solid #231810' }}>
                      <td style={{ padding: '12px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <img src={p.image || p.images?.[0]} alt={p.name} style={{ width: '40px', height: '48px', objectFit: 'cover', borderRadius: '6px' }} />
                        <span style={{ color: '#F9F6F0', fontWeight: 600 }}>{p.name}</span>
                      </td>
                      <td style={{ padding: '12px', color: '#B3A898' }}>{p.category}</td>
                      <td style={{ padding: '12px', color: '#C5A059', fontWeight: 600 }}>{formatPrice(p.price)}</td>
                      <td style={{ padding: '12px', color: p.stockQuantity > 0 ? '#10B981' : '#EF4444' }}>
                        {p.stockQuantity ?? 0}
                      </td>
                      <td style={{ padding: '12px' }}>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button
                            onClick={() => openEditProduct(p)}
                            style={{ background: '#3B82F622', color: '#3B82F6', border: 'none', padding: '6px 10px', borderRadius: '6px', cursor: 'pointer' }}
                            title="Edit product"
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            onClick={() => handleDeleteProduct(p._id, p.name)}
                            style={{ background: '#EF444422', color: '#EF4444', border: 'none', padding: '6px 10px', borderRadius: '6px', cursor: 'pointer' }}
                            title="Delete product"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* INQUIRIES TAB */}
        {activeTab === 'inquiries' && (
          <div style={{ background: 'linear-gradient(135deg, #1A120B, #231810)', border: '1px solid #2A1F14', borderRadius: '16px', padding: '24px' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#F9F6F0', margin: '0 0 20px' }}>Customer Inquiries</h2>
            {inquiries.length === 0 ? (
              <p style={{ color: '#B3A898' }}>No inquiries yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {inquiries.map((inq) => (
                  <div key={inq._id} style={{ background: '#0D0906', border: '1px solid #2A1F14', borderRadius: '10px', padding: '16px', display: 'flex', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, color: '#F9F6F0' }}>{inq.name} <span style={{ color: '#B3A898', fontWeight: 400, fontSize: '0.8rem' }}>({inq.email})</span></div>
                      <div style={{ color: '#C5A059', fontSize: '0.82rem', margin: '4px 0' }}>{inq.subject}</div>
                      <div style={{ color: '#B3A898', fontSize: '0.84rem' }}>{inq.message}</div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
                      <select
                        value={inq.status}
                        onChange={(e) => handleInquiryStatusChange(inq._id, e.target.value)}
                        style={{ background: '#1A120B', color: '#F9F6F0', border: '1px solid #3A2C1E', borderRadius: '6px', padding: '5px 8px', fontSize: '0.8rem' }}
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

        {/* USERS TAB */}
        {activeTab === 'users' && (
          <div style={{ background: 'linear-gradient(135deg, #1A120B, #231810)', border: '1px solid #2A1F14', borderRadius: '16px', padding: '24px' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#F9F6F0', margin: '0 0 20px' }}>Registered Users</h2>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #2A1F14' }}>
                    {['Name', 'Email', 'Phone', 'Role', 'Joined'].map((h) => (
                      <th key={h} style={{ padding: '10px 12px', textAlign: 'left', color: '#B3A898' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u._id} style={{ borderBottom: '1px solid #231810' }}>
                      <td style={{ padding: '12px', color: '#F9F6F0', fontWeight: 600 }}>{u.name}</td>
                      <td style={{ padding: '12px', color: '#B3A898' }}>{u.email}</td>
                      <td style={{ padding: '12px', color: '#B3A898' }}>{u.phone || '—'}</td>
                      <td style={{ padding: '12px', color: u.role === 'admin' ? '#C5A059' : '#10B981', fontWeight: 600 }}>{u.role}</td>
                      <td style={{ padding: '12px', color: '#B3A898', fontSize: '0.78rem' }}>{formatDate(u.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <p style={{ textAlign: 'center', color: '#5A4A3A', fontSize: '0.75rem', marginTop: '20px' }}>
          Last refreshed: {lastRefresh.toLocaleTimeString('en-IN')}
        </p>
      </div>

      {/* Product Create/Edit Modal */}
      {showProductForm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '20px' }}>
          <div style={{ background: '#1A120B', border: '1px solid #C5A059', borderRadius: '14px', maxWidth: '560px', width: '100%', padding: '24px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
              <h3 style={{ margin: 0, color: '#C5A059' }}>{editingProductId ? 'Edit Product' : 'Add New Product'}</h3>
              <button onClick={() => setShowProductForm(false)} style={{ background: 'none', border: 'none', color: '#F9F6F0', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSaveProduct} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <input required placeholder="Product Name *" value={productForm.name} onChange={(e) => setProductForm({ ...productForm, name: e.target.value })} style={{ padding: '10px', borderRadius: '6px', background: '#0D0906', color: '#F9F6F0', border: '1px solid #3A2C1E' }} />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <input required placeholder="Category *" value={productForm.category} onChange={(e) => setProductForm({ ...productForm, category: e.target.value })} style={{ padding: '10px', borderRadius: '6px', background: '#0D0906', color: '#F9F6F0', border: '1px solid #3A2C1E' }} />
                <input placeholder="SubCategory" value={productForm.subCategory} onChange={(e) => setProductForm({ ...productForm, subCategory: e.target.value })} style={{ padding: '10px', borderRadius: '6px', background: '#0D0906', color: '#F9F6F0', border: '1px solid #3A2C1E' }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                <input required type="number" min="0" placeholder="Price (₹) *" value={productForm.price} onChange={(e) => setProductForm({ ...productForm, price: e.target.value })} style={{ padding: '10px', borderRadius: '6px', background: '#0D0906', color: '#F9F6F0', border: '1px solid #3A2C1E' }} />
                <input type="number" min="0" placeholder="Original Price" value={productForm.originalPrice} onChange={(e) => setProductForm({ ...productForm, originalPrice: e.target.value })} style={{ padding: '10px', borderRadius: '6px', background: '#0D0906', color: '#F9F6F0', border: '1px solid #3A2C1E' }} />
                <input required type="number" min="0" placeholder="Stock *" value={productForm.stockQuantity} onChange={(e) => setProductForm({ ...productForm, stockQuantity: e.target.value })} style={{ padding: '10px', borderRadius: '6px', background: '#0D0906', color: '#F9F6F0', border: '1px solid #3A2C1E' }} />
              </div>
              <input required placeholder="Image URL *" value={productForm.image} onChange={(e) => setProductForm({ ...productForm, image: e.target.value })} style={{ padding: '10px', borderRadius: '6px', background: '#0D0906', color: '#F9F6F0', border: '1px solid #3A2C1E' }} />
              <input placeholder="Sizes (comma separated, e.g. S, M, L, XL)" value={productForm.sizes} onChange={(e) => setProductForm({ ...productForm, sizes: e.target.value })} style={{ padding: '10px', borderRadius: '6px', background: '#0D0906', color: '#F9F6F0', border: '1px solid #3A2C1E' }} />
              <textarea required rows={3} placeholder="Description *" value={productForm.description} onChange={(e) => setProductForm({ ...productForm, description: e.target.value })} style={{ padding: '10px', borderRadius: '6px', background: '#0D0906', color: '#F9F6F0', border: '1px solid #3A2C1E' }} />
              <div style={{ display: 'flex', gap: '16px', fontSize: '0.85rem', color: '#B3A898' }}>
                <label><input type="checkbox" checked={productForm.isFeatured} onChange={(e) => setProductForm({ ...productForm, isFeatured: e.target.checked })} /> Featured</label>
                <label><input type="checkbox" checked={productForm.isNewArrival} onChange={(e) => setProductForm({ ...productForm, isNewArrival: e.target.checked })} /> New Arrival</label>
                <label><input type="checkbox" checked={productForm.isBestSeller} onChange={(e) => setProductForm({ ...productForm, isBestSeller: e.target.checked })} /> Bestseller</label>
              </div>
              <button type="submit" disabled={savingProduct} style={{ background: '#C5A059', color: '#1A120B', padding: '12px', borderRadius: '8px', fontWeight: 700, border: 'none', cursor: 'pointer', marginTop: '6px' }}>
                {savingProduct ? 'Saving...' : editingProductId ? 'Update Product' : 'Create Product'}
              </button>
            </form>
          </div>
        </div>
      )}

      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
};

export default Admin;
