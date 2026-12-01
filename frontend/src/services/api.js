import axios from 'axios';
import { API_URL } from '../config';

const api = axios.create({ baseURL: API_URL });

const token = localStorage.getItem('ss_token');
if (token) api.defaults.headers.common.Authorization = `Bearer ${token}`;

export const setAuthToken = (t) => {
  if (t) api.defaults.headers.common.Authorization = `Bearer ${t}`;
  else delete api.defaults.headers.common.Authorization;
};

export const errorMessage = (err, fallback = 'Une erreur est survenue') =>
  err?.response?.data?.message || err?.message || fallback;

export default api;
