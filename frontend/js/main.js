import { onReady } from './lib/dom.js';
import { initCartBadge } from './components/cart-badge.js';
import { ENV, ENVIRONMENTS, isLocal, isProduction, setEnvironment, clearEnvironmentOverride } from './env.js';
import { ENDPOINTS, toAbsoluteUrl } from './api/endpoints.js';
import { ApiError, get } from './api/http.js';
import * as products from './api/products.js';
import * as cart from './store/cart.js';
import * as orders from './store/orders.js';
import * as types from './lib/types.js';
import * as format from './lib/format.js';
import { routes } from './routes.js';

window.RainyDays = {
  env: { ENV, ENVIRONMENTS, isLocal, isProduction, setEnvironment, clearEnvironmentOverride },
  http: { get, ApiError },
  endpoints: { ENDPOINTS, toAbsoluteUrl },
  api: { products },
  cart,
  orders,
  types,
  format,
  routes,
};

onReady(() => {
  initCartBadge();
});
