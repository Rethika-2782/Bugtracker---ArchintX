// Relative by default so the same build works behind the Vite dev proxy and on the deployed site.
const API_BASE = import.meta.env.VITE_API_URL || '/api';

const getHeaders = (isMultipart = false) => {
  const token = localStorage.getItem('bugtrack_token');
  const headers = {};
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (!isMultipart) {
    headers['Content-Type'] = 'application/json';
  }
  return headers;
};

export const api = {
  // Auth
  async register(data) {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Failed to register');
    return result;
  },

  async login(data) {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Failed to login');
    return result;
  },

  // Users
  async getProfile() {
    const res = await fetch(`${API_BASE}/users/profile`, {
      headers: getHeaders(),
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Failed to fetch profile');
    return result.user;
  },

  async getUsers() {
    const res = await fetch(`${API_BASE}/users`, {
      headers: getHeaders(),
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Failed to fetch users');
    return result.users;
  },

  async updateUserRole(userId, role) {
    const res = await fetch(`${API_BASE}/users/${userId}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify({ role }),
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Failed to update role');
    return result;
  },

  // Bugs
  async getBugs(params = {}) {
    const query = new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE}/bugs${query ? `?${query}` : ''}`, {
      headers: getHeaders(),
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Failed to fetch bugs');
    return result.bugs;
  },

  async getBugDetails(id) {
    const res = await fetch(`${API_BASE}/bugs/${id}`, {
      headers: getHeaders(),
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Failed to fetch bug details');
    return result.bug;
  },

  async createBug(formDataOrJson) {
    const isFormData = formDataOrJson instanceof FormData;
    const res = await fetch(`${API_BASE}/bugs`, {
      method: 'POST',
      headers: getHeaders(isFormData),
      body: isFormData ? formDataOrJson : JSON.stringify(formDataOrJson),
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Failed to submit bug report');
    return result;
  },

  async updateBug(id, updateData) {
    const res = await fetch(`${API_BASE}/bugs/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(updateData),
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Failed to update bug');
    return result;
  },

  async assignBug(bugId, developerId) {
    const res = await fetch(`${API_BASE}/bugs/${bugId}/assign`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ developer_id: developerId }),
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Failed to assign bug');
    return result;
  },

  async addComment(bugId, commentText) {
    const res = await fetch(`${API_BASE}/bugs/${bugId}/comments`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ comment_text: commentText }),
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Failed to post comment');
    return result.comment;
  },

  // Dashboard Stats
  async getDashboardStats() {
    const res = await fetch(`${API_BASE}/dashboard/stats`, {
      headers: getHeaders(),
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Failed to fetch dashboard statistics');
    return result;
  }
};
