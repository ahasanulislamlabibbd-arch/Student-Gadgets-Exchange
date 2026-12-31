import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('cgh_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem('cgh_token')) {
      const path = window.location.pathname;
      if (path !== '/login' && path !== '/register') {
        localStorage.removeItem('cgh_token');
      }
    }
    return Promise.reject(error);
  }
);

export function resolveMediaUrl(path) {
  if (!path) return '/assets/gadgets/default-gadget.svg';
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) {
    return path;
  }
  const backendOrigin = import.meta.env.VITE_BACKEND_ORIGIN || '';
  return `${backendOrigin}${path.startsWith('/') ? path : `/${path}`}`;
}

export function formatPrice(price, listingType) {
  if (listingType === 'donate' || Number(price) === 0) {
    return 'Free / Donate';
  }
  return `$${Number(price).toLocaleString()}`;
}

export default api;
