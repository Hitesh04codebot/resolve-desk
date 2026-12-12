// Configured Axios instance with JWT attachment and 401 session-expiry handling.
// Imported by all resource API modules in src/api/.
import axios from 'axios';
import toast from 'react-hot-toast';

export const TOKEN_KEY = 'resolvedesk_token';

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api/v1'
});

client.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

client.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const code = error.response?.data?.error?.code;

    if (
      status === 401 &&
      (code === 'TOKEN_EXPIRED' || code === 'TOKEN_INVALID' || code === 'UNAUTHENTICATED')
    ) {
      localStorage.removeItem(TOKEN_KEY);
      if (window.location.pathname !== '/login') {
        toast.error('Session expired, please sign in again');
        window.location.assign('/login');
      }
    }

    return Promise.reject(error);
  }
);

export function getApiError(err) {
  const apiErr = err?.response?.data?.error;
  if (apiErr) {
    return apiErr;
  }
  return {
    code: 'NETWORK_ERROR',
    message: 'Unable to reach the server. Please try again.',
    details: []
  };
}

export default client;
