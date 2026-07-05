import Cookies from 'js-cookie';
import api from './api';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface User {
  id: string;
  email: string;
  isAdmin?: boolean;
}

export async function login(credentials: LoginCredentials): Promise<{ access_token: string; user: User }> {
  const response = await api.post('/auth/login', credentials);
  const { access_token, user } = response.data;
  
  if (!access_token) {
    throw new Error('No access token received from server');
  }
  
  // Set cookie with proper options
  Cookies.set('token', access_token, { 
    expires: 7,
    sameSite: 'lax',
    secure: false // Set to false for localhost development
  });
  
  return { access_token, user };
}

export function logout() {
  Cookies.remove('token');
  if (typeof window !== 'undefined') {
    // Construct clean URL to avoid URL construction issues with IP addresses
    const protocol = window.location.protocol;
    const host = window.location.host;
    const loginUrl = `${protocol}//${host}/login`;
    window.location.replace(loginUrl);
  }
}

export function getToken(): string | undefined {
  return Cookies.get('token');
}

export function isAuthenticated(): boolean {
  return !!getToken();
}

export async function getCurrentUser(): Promise<User | null> {
  try {
    const response = await api.get('/auth/me');
    return response.data;
  } catch (error) {
    return null;
  }
}

export function isAdmin(user: User | null): boolean {
  return user?.isAdmin === true;
}
