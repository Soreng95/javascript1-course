import { ENDPOINTS } from './endpoints.js';
import { get } from './http.js';
import { parseProduct, parseProductList } from './schemas.js';
import { filterProducts } from '../lib/catalogue.js';
import { assertNonEmptyString } from '../lib/types.js';

// The Noroff API has no query parameters for filtering or sorting, and only returns
// twelve products, so the whole list is fetched and filtered in the browser.
export const getProducts = async (filters = {}) => {
  const products = await get(ENDPOINTS.products.list(), { validate: parseProductList });
  return filterProducts(products, filters);
};

export const getProduct = (id) => {
  assertNonEmptyString(id, 'productId');
  return get(ENDPOINTS.products.detail(id), { validate: parseProduct });
};
