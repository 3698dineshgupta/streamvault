/**
 * API Utility
 * - All requests go through this module (easy to obfuscate/encrypt)
 * - Auth token is attached automatically
 * - Errors are normalized
 */

import axios from 'axios';

const API_BASE = process.env.REACT_APP_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 15000,
  withCredentials: true,
});

// Attach JWT to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('sv_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle auth errors globally
api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('sv_token');
      localStorage.removeItem('sv_user');
    }
    return Promise.reject(err.response?.data || err);
  }
);

// ─── Video API ───────────────────────────────
export const fetchVideos = (params = {}) =>
  api.get('/videos', { params }).then(r => r.data);

export const fetchVideoBySlug = (slug) =>
  api.get(`/videos/${slug}`).then(r => r.data);

export const searchVideos = (q) =>
  api.get('/videos/search', { params: { q } }).then(r => r.data);

export const fetchCategories = () =>
  api.get('/videos/categories').then(r => r.data);

export const fetchRecentVideos = () =>
  api.get('/videos/recent').then(r => r.data);

export const saveWatchProgress = (slug, progress) =>
  api.put(`/videos/progress/${slug}`, { progress }).then(r => r.data);

// ─── Stream API ──────────────────────────────
// Returns a secure, short-lived stream URL token
export const getStreamUrl = (slug) =>
  api.get(`/stream/url/${slug}`).then(r => r.data);

// ─── Auth API ────────────────────────────────
export const login = (email, password) =>
  api.post('/auth/login', { email, password }).then(r => r.data);

export const adminLogin = (username, password) =>
  api.post('/auth/admin-login', { username, password }).then(r => r.data);

export const register = (username, email, password) =>
  api.post('/auth/register', { username, email, password }).then(r => r.data);

export const getMe = () =>
  api.get('/auth/me').then(r => r.data);

export const getContinueWatching = () =>
  api.get('/auth/continue-watching').then(r => r.data);

// ─── Admin API ───────────────────────────────
export const adminListVideos = () =>
  api.get('/admin/videos').then(r => r.data);

export const adminAddVideo = (data) =>
  api.post('/admin/videos', data).then(r => r.data);

export const adminUpdateVideo = (id, data) =>
  api.put(`/admin/videos/${id}`, data).then(r => r.data);

export const adminDeleteVideo = (id) =>
  api.delete(`/admin/videos/${id}`).then(r => r.data);

export const adminGenerateLink = (id) =>
  api.post(`/admin/videos/${id}/generate-link`).then(r => r.data);

export default api;
