import { API_BASE_URL } from '../config.js';

const path = (value) => (value.startsWith('/') ? value : `/${value}`);

export const ENDPOINTS = {
  products: {
    list: () => '/rainy-days',
    detail: (id) => `/rainy-days/${encodeURIComponent(id)}`,
  },
};

export const toAbsoluteUrl = (endpoint) => `${API_BASE_URL}${path(endpoint)}`;
