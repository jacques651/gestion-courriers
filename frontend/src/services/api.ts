import axios from 'axios';

const API_BASE_URL = 'http://192.168.100.140:5000';

const api = axios.create({
  baseURL: API_BASE_URL,
});

// Intercepteur pour ajouter le token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authService = {
  login: (email: string, password: string) => 
    api.post('/auth/login', { email, password }),
};

export const courrierService = {
  getAll: () => api.get('/courriers'),
  create: (data: any) => api.post('/courriers', data),
  getById: (id: number) => api.get(`/courriers/${id}`),
  update: (id: number, data: any) => api.put(`/courriers/${id}`, data),
  delete: (id: number) => api.delete(`/courriers/${id}`),
};

export default api;