import React from 'react';
import {
  CheckCircle,
  Clock,
  Truck,
  XCircle,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
} from 'lucide-react';

export const formatPrice = (n) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n || 0);

export const formatDate = (d) =>
  d
    ? new Date(d).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '—';

export const StatusBadge = ({ status }) => {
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
        fontSize: '0.74rem',
        fontWeight: 600,
        background: cfg.bg,
        color: cfg.color,
        padding: '3px 9px',
        borderRadius: '20px',
        whiteSpace: 'nowrap',
      }}
    >
      <Icon size={12} /> {status}
    </span>
  );
};

export const StatCard = ({ icon: Icon, label, value, color, sub }) => (
  <div className="admin-card" style={{ borderColor: `${color}33`, position: 'relative', overflow: 'hidden' }}>
    <div
      style={{
        position: 'absolute',
        top: '-28px',
        right: '-28px',
        width: '90px',
        height: '90px',
        borderRadius: '50%',
        background: `${color}18`,
        filter: 'blur(18px)',
      }}
    />
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
      <div style={{ background: `${color}22`, borderRadius: '10px', padding: '9px', display: 'inline-flex' }}>
        <Icon size={20} style={{ color }} />
      </div>
    </div>
    <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#F9F6F0', letterSpacing: '-0.5px' }}>
      {value}
    </div>
    <div style={{ fontSize: '0.82rem', color: '#B3A898', marginTop: '2px' }}>{label}</div>
    {sub && <div style={{ fontSize: '0.74rem', color, marginTop: '4px' }}>{sub}</div>}
  </div>
);

export const PaginationBar = ({ page, pages, total, onPageChange }) => {
  if (!pages || pages <= 1) return null;
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '18px', flexWrap: 'wrap', gap: '10px' }}>
      <span style={{ fontSize: '0.8rem', color: '#B3A898' }}>
        Page {page} of {pages} ({total} total)
      </span>
      <div style={{ display: 'flex', gap: '8px' }}>
        <button
          className="admin-btn-ghost"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft size={15} /> Prev
        </button>
        <button
          className="admin-btn-ghost"
          disabled={page >= pages}
          onClick={() => onPageChange(page + 1)}
        >
          Next <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
};

export const ConfirmDialog = ({ open, title, message, confirmLabel = 'Delete', onConfirm, onCancel, loading = false, children }) => {
  if (!open) return null;
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10000, padding: '20px' }}>
      <div style={{ background: '#1A120B', border: '1px solid #EF444466', borderRadius: '14px', maxWidth: '440px', width: '100%', padding: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px', color: '#EF4444' }}>
          <AlertTriangle size={22} />
          <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#F9F6F0' }}>{title}</h3>
        </div>
        <p style={{ color: '#B3A898', fontSize: '0.88rem', lineHeight: 1.5, marginBottom: '16px' }}>
          {message}
        </p>
        {children}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '18px' }}>
          <button type="button" className="admin-btn-ghost" onClick={onCancel} disabled={loading}>
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            style={{
              background: '#EF4444',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '8px',
              padding: '8px 16px',
              fontWeight: 700,
              fontSize: '0.84rem',
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.6 : 1,
            }}
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
