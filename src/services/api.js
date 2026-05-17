import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach bearer token to every outgoing request.
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// On 401, drop local auth state and bounce the user to a login screen.
// The /auth/me check on initial load handles 401 itself; this guard is for
// every other call where a token has gone stale mid-session.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      const url = error.config?.url || '';
      // /auth/me is the initial-load probe; AuthContext handles it directly.
      if (!url.endsWith('/auth/me')) {
        window.dispatchEvent(new CustomEvent('auth:logout'));
        const path = window.location.pathname;
        let loginPath = '/citizen/login';
        if (path.startsWith('/officer')) loginPath = '/officer/login';
        else if (path.startsWith('/appellate')) loginPath = '/officer/login';
        else if (path.startsWith('/admin')) loginPath = '/officer/login';
        if (path !== loginPath && !path.endsWith('/login')) {
          window.location.replace(loginPath);
        }
      }
    }
    return Promise.reject(error);
  }
);

export const authService = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  getMe: () => api.get('/auth/me'),
};

export const grievanceService = {
  create: (formData) => api.post('/grievances', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  getAll: (params) => api.get('/grievances', { params }),
  getById: (id) => api.get(`/grievances/${id}`),
  updateStatus: (id, payload) =>
    api.put(`/grievances/${id}/status`, typeof payload === 'string' ? { status: payload } : payload),
  submitAppellateDecision: (id, payload) => api.put(`/grievances/${id}/appellate-decision`, payload),
};

export const feedbackService = {
  submit: (payload) => api.post('/feedback', payload),
  getByGrievance: (grievanceId) => api.get('/feedback', { params: { grievanceId } }),
};

export const notificationService = {
  list: (params) => api.get('/notifications', { params }),
  markRead: (id) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put('/notifications/read-all'),
};

export const userService = {
  getProfile: () => api.get('/users/profile'),
  updateProfile: (formData) =>
    api.put('/users/profile', formData, formData instanceof FormData
      ? { headers: { 'Content-Type': 'multipart/form-data' } }
      : undefined),
  changePassword: (payload) => api.post('/users/change-password', payload),
  getMyStats: () => api.get('/users/me/stats'),
};

export default api;
