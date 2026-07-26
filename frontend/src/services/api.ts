import axios from 'axios';

const api = axios.create({
  baseURL: 'http://127.0.0.1:8000/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 0, // 0 = No timeout (wait indefinitely for local LLM generation)
});

api.interceptors.request.use(
  (config) => {
    config.headers['Authorization'] = `Bearer demo-pharma-jwt-token`;
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error.response?.data?.detail || error.message || 'An unexpected API error occurred.';
    console.error('API Error:', message);
    return Promise.reject(new Error(message));
  }
);

export default api;
