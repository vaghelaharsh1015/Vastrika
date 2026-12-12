// API Service for Vastrika Frontend -> Backend communication
const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD ? '/api' : 'http://localhost:5000/api');

const getAuthHeaders = () => {
  const token = localStorage.getItem('vastrika_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

export const normalizeProduct = (p) => {
  if (!p) return null;
  const images =
    Array.isArray(p.gallery) && p.gallery.length > 0
      ? p.gallery
      : p.images && p.images.length > 0
      ? p.images
      : p.image
      ? [p.image]
      : [];

  return {
    ...p,
    id: p.customId || p.id || p._id,
    _id: p._id,
    image: p.image || images[0] || '',
    images,
    isNew: p.isNewArrival ?? p.isNew ?? false,
    tag:
      p.tag ||
      (Array.isArray(p.tags) && p.tags[0]) ||
      (p.isBestSeller ? 'Bestseller' : p.isNewArrival ? 'New Arrival' : ''),
    color: p.color || (Array.isArray(p.colors) && p.colors[0]?.name) || 'Default',
  };
};

const request = async (endpoint, options = {}) => {
  const res = await fetch(`${API_BASE_URL}${endpoint}`, options);
  const rawText = await res.text();
  let data = null;
  try {
    data = rawText ? JSON.parse(rawText) : {};
  } catch {
    data = {
      success: false,
      message: res.statusText
        ? `Server error (${res.status} ${res.statusText})`
        : `Unexpected server response (HTTP ${res.status})`,
    };
  }
  if (!res.ok && data && data.success === undefined) {
    data.success = false;
  }
  return { ...data, status: res.status };
};

export const api = {
  // 1. Authentication & Profile
  async register(userData) {
    return request('/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData),
    });
  },

  async login(credentials) {
    return request('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    });
  },

  async getProfile() {
    return request('/auth/profile', {
      headers: getAuthHeaders(),
    });
  },

  async updateProfile(profileData) {
    return request('/auth/profile', {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(profileData),
    });
  },

  async getAllUsers(params = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
    );
    const qs = new URLSearchParams(cleanParams).toString();
    return request(`/admin/users${qs ? `?${qs}` : ''}`, {
      headers: getAuthHeaders(),
    });
  },

  async getAdminUserDetails(id) {
    return request(`/admin/users/${encodeURIComponent(id)}`, {
      headers: getAuthHeaders(),
    });
  },

  async updateAdminUser(id, data) {
    return request(`/admin/users/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
  },

  async deleteAdminUser(id) {
    return request(`/admin/users/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
  },

  // 2. Products
  async getProducts(params = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
    );
    const queryString = new URLSearchParams(cleanParams).toString();
    const res = await request(`/products${queryString ? `?${queryString}` : ''}`);
    if (res.success && Array.isArray(res.data)) {
      res.data = res.data.map(normalizeProduct);
    }
    return res;
  },

  async getProductById(id) {
    const res = await request(`/products/${encodeURIComponent(id)}`);
    if (res.success && res.data) {
      res.data = normalizeProduct(res.data);
    }
    return res;
  },

  async getCategoriesSummary() {
    return request('/products/categories/summary');
  },

  async createProduct(productData) {
    const res = await request('/products', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(productData),
    });
    if (res.success && res.data) {
      res.data = normalizeProduct(res.data);
    }
    return res;
  },

  async updateProduct(id, productData) {
    const res = await request(`/products/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(productData),
    });
    if (res.success && res.data) {
      res.data = normalizeProduct(res.data);
    }
    return res;
  },

  async deleteProduct(id) {
    return request(`/products/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
  },

  async updateProductStock(id, stockQuantity) {
    return request(`/products/${encodeURIComponent(id)}/stock`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ stockQuantity }),
    });
  },

  async createProductReview(id, reviewData) {
    const res = await request(`/products/${encodeURIComponent(id)}/reviews`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(reviewData),
    });
    if (res.success && res.data) {
      res.data = normalizeProduct(res.data);
    }
    return res;
  },

  // 3. Orders
  async createOrder(orderData) {
    return request('/orders', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(orderData),
    });
  },

  async getMyOrders() {
    return request('/orders/myorders', {
      headers: getAuthHeaders(),
    });
  },

  async getOrderById(id) {
    return request(`/orders/${encodeURIComponent(id)}`, {
      headers: getAuthHeaders(),
    });
  },

  async getAllOrders(params = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
    );
    const qs = new URLSearchParams(cleanParams).toString();
    return request(`/orders${qs ? `?${qs}` : ''}`, {
      headers: getAuthHeaders(),
    });
  },

  async updateOrderStatus(id, statusData) {
    return request(`/orders/${encodeURIComponent(id)}/status`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(statusData),
    });
  },

  // 4. Contact Inquiries
  async submitContact(inquiryData) {
    return request('/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(inquiryData),
    });
  },

  async getAllInquiries() {
    return request('/contact', {
      headers: getAuthHeaders(),
    });
  },

  async updateInquiryStatus(id, status) {
    return request(`/contact/${encodeURIComponent(id)}/status`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status }),
    });
  },

  // 5. Categories & Coupons
  async getCategories(params = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
    );
    const qs = new URLSearchParams(cleanParams).toString();
    return request(`/categories${qs ? `?${qs}` : ''}`);
  },

  async createCategory(data) {
    return request('/categories', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
  },

  async updateCategory(id, data) {
    return request(`/categories/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
  },

  async deleteCategory(id, reassignTo = '') {
    const qs = reassignTo ? `?reassignTo=${encodeURIComponent(reassignTo)}` : '';
    return request(`/categories/${encodeURIComponent(id)}${qs}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
  },

  async getCoupons() {
    return request('/coupons', {
      headers: getAuthHeaders(),
    });
  },

  async createCoupon(data) {
    return request('/coupons', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
  },

  async updateCoupon(id, data) {
    return request(`/coupons/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
  },

  async deleteCoupon(id) {
    return request(`/coupons/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
  },

  async validateCoupon(code, orderAmount) {
    return request('/coupons/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, orderAmount }),
    });
  },

  // 6. Admin Dashboard
  async getAdminStats() {
    return request('/admin/dashboard', {
      headers: getAuthHeaders(),
    });
  },

  // 6. Health check
  async checkHealth() {
    try {
      return await request('/health');
    } catch {
      return { success: false, database: 'Disconnected' };
    }
  },
};

export default api;
