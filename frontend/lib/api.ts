import axios from 'axios';
import Cookies from 'js-cookie';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001',
  withCredentials: false,
});

// Flag to prevent multiple simultaneous redirects
let isRedirecting = false;

// Add token to requests
api.interceptors.request.use((config) => {
  const token = Cookies.get('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Only handle 401 errors, and only if we're not already on the login page
    if (error.response?.status === 401 && typeof window !== 'undefined' && !isRedirecting) {
      const currentPath = window.location.pathname;
      const currentUrl = window.location.href;
      const host = window.location.host;
      
      // Check if URL is already malformed (contains repeated host in pathname)
      if (currentPath.includes(host) || currentUrl.includes(host + '/' + host)) {
        // URL is already malformed, redirect to root using origin to reset
        isRedirecting = true;
        Cookies.remove('token');
        const protocol = window.location.protocol;
        const cleanUrl = `${protocol}//${host}/`;
        window.location.replace(cleanUrl);
        return Promise.reject(error);
      }
      
      if (currentPath !== '/login' && !currentPath.startsWith('/login')) {
        isRedirecting = true;
        Cookies.remove('token');
        // Construct clean URL to avoid any pathname issues
        const protocol = window.location.protocol;
        const cleanLoginUrl = `${protocol}//${host}/login`;
        window.location.replace(cleanLoginUrl);
      }
    }
    return Promise.reject(error);
  },
);

export default api;

