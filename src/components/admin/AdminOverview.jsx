import React from 'react';
import {
  IndianRupee,
  ShoppingBag,
  Package,
  Users,
  Clock,
  CheckCircle,
  AlertTriangle,
  BarChart2,
  TrendingUp,
} from 'lucide-react';
import { StatCard, StatusBadge, formatPrice, formatDate } from './AdminShared';

const AdminOverview = ({ stats, onNavigate }) => {
  if (!stats) return null;

  const salesData = stats.salesOverview || [];
  const maxRevenue = Math.max(1, ...salesData.map((d) => d.revenue || 0));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* KPI Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
        <StatCard icon={IndianRupee} label="Total Revenue" value={formatPrice(stats.totalRevenue)} color="#C5A059" sub="Excluding cancelled orders" />
        <StatCard icon={ShoppingBag} label="Total Orders" value={(stats.totalOrders || 0).toLocaleString('en-IN')} color="#3B82F6" sub={`${stats.totalInquiries || 0} inquiries`} />
        <StatCard icon={Package} label="Total Products" value={(stats.totalProducts || 0).toLocaleString('en-IN')} color="#10B981" sub={`${stats.outOfStockCount || 0} out of stock`} />
        <StatCard icon={Users} label="Registered Users" value={(stats.totalUsers || 0).toLocaleString('en-IN')} color="#8B5CF6" sub="Customer accounts" />
        <StatCard icon={Clock} label="Pending Orders" value={(stats.pendingOrders || 0).toLocaleString('en-IN')} color="#F59E0B" sub="Placed & Processing" />
        <StatCard icon={CheckCircle} label="Delivered Orders" value={(stats.deliveredOrders || 0).toLocaleString('en-IN')} color="#10B981" sub="Completed deliveries" />
        <StatCard icon={AlertTriangle} label="Low Stock Alerts" value={(stats.lowStockCount || 0).toLocaleString('en-IN')} color="#EF4444" sub="5 or fewer units left" />
      </div>

      {/* Sales Overview Chart */}
      <div className="admin-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <TrendingUp size={18} style={{ color: '#C5A059' }} />
            <h2 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>Sales Overview (Last 30 Days)</h2>
          </div>
          <span style={{ fontSize: '0.78rem', color: '#B3A898' }}>Daily revenue from verified orders</span>
        </div>

        {salesData.length === 0 ? (
          <p style={{ color: '#B3A898', fontSize: '0.88rem', margin: 0 }}>No order revenue recorded in the last 30 days.</p>
        ) : (
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '10px', height: '180px', paddingTop: '20px', overflowX: 'auto' }}>
            {salesData.map((day) => {
              const heightPct = Math.max(8, Math.round(((day.revenue || 0) / maxRevenue) * 100));
              return (
                <div
                  key={day._id}
                  style={{ flex: '1 0 42px', display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end', gap: '6px' }}
                  title={`${day._id}: ${formatPrice(day.revenue)} (${day.orders} orders)`}
                >
                  <span style={{ fontSize: '0.68rem', color: '#C5A059', fontWeight: 600 }}>
                    {day.revenue >= 1000 ? `₹${(day.revenue / 1000).toFixed(1)}k` : `₹${day.revenue}`}
                  </span>
                  <div
                    style={{
                      width: '100%',
                      maxWidth: '34px',
                      height: `${heightPct}%`,
                      background: 'linear-gradient(180deg, #C5A059 0%, #6B1724 100%)',
                      borderRadius: '6px 6px 2px 2px',
                      transition: 'height 0.4s ease',
                    }}
                  />
                  <span style={{ fontSize: '0.68rem', color: '#B3A898', whiteSpace: 'nowrap' }}>
                    {day._id.slice(5)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Breakdown Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
        <div className="admin-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <BarChart2 size={18} style={{ color: '#C5A059' }} />
            <h2 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>Order Status</h2>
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

        <div className="admin-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AlertTriangle size={18} style={{ color: '#EF4444' }} />
              <h2 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>Low Stock Products</h2>
            </div>
            <button className="admin-btn-ghost" style={{ padding: '4px 10px', fontSize: '0.75rem' }} onClick={() => onNavigate('inventory')}>
              Manage
            </button>
          </div>
          {stats.lowStockProducts?.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {stats.lowStockProducts.slice(0, 5).map((p) => (
                <div key={p._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem', paddingBottom: '8px', borderBottom: '1px solid #20160E' }}>
                  <span style={{ color: '#F9F6F0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '210px' }}>{p.name}</span>
                  <span style={{ color: '#EF4444', fontWeight: 700 }}>{p.stockQuantity} left</span>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: '#10B981', fontSize: '0.85rem' }}>All products are well stocked.</p>
          )}
        </div>
      </div>

      {/* Recent Orders & Recent Users */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
        <div className="admin-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h2 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>Recent Orders</h2>
            <button className="admin-btn-ghost" style={{ padding: '4px 10px', fontSize: '0.75rem' }} onClick={() => onNavigate('orders')}>
              View All
            </button>
          </div>
          {stats.recentOrders?.length > 0 ? (
            <div style={{ overflowX: 'auto' }}>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Customer</th>
                    <th>Total</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recentOrders.map((o) => (
                    <tr key={o._id}>
                      <td style={{ color: '#C5A059', fontFamily: 'monospace' }}>#{o._id.slice(-6).toUpperCase()}</td>
                      <td>{o.user?.name || o.guestInfo?.fullName || 'Guest'}</td>
                      <td style={{ color: '#10B981', fontWeight: 600 }}>{formatPrice(o.totalPrice)}</td>
                      <td><StatusBadge status={o.orderStatus} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p style={{ color: '#B3A898', fontSize: '0.85rem' }}>No recent orders.</p>
          )}
        </div>

        <div className="admin-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h2 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>Recent Registered Users</h2>
            <button className="admin-btn-ghost" style={{ padding: '4px 10px', fontSize: '0.75rem' }} onClick={() => onNavigate('users')}>
              View All
            </button>
          </div>
          {stats.recentUsers?.length > 0 ? (
            <div style={{ overflowX: 'auto' }}>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recentUsers.map((u) => (
                    <tr key={u._id}>
                      <td style={{ fontWeight: 600 }}>{u.name}</td>
                      <td style={{ color: '#B3A898', fontSize: '0.8rem' }}>{u.email}</td>
                      <td style={{ color: '#B3A898', fontSize: '0.78rem' }}>{formatDate(u.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p style={{ color: '#B3A898', fontSize: '0.85rem' }}>No registered users yet.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminOverview;
