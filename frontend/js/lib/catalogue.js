const matches = (value, wanted) => String(value ?? '').toLowerCase() === String(wanted).toLowerCase();

const byGender = (products, gender) =>
  gender ? products.filter((product) => matches(product.gender, gender)) : products;

const byTag = (products, tag) =>
  tag ? products.filter((product) => (product.tags ?? []).some((value) => matches(value, tag))) : products;

const byColour = (products, baseColor) =>
  baseColor ? products.filter((product) => matches(product.baseColor, baseColor)) : products;

const bySize = (products, size) =>
  size ? products.filter((product) => (product.sizes ?? []).some((value) => matches(value, size))) : products;

const bySearch = (products, search) => {
  if (!search) return products;

  const term = search.toLowerCase();
  return products.filter(
    (product) =>
      product.title.toLowerCase().includes(term) || product.description.toLowerCase().includes(term),
  );
};

const SORTABLE_FIELDS = ['title', 'price', 'discountedPrice'];

const sortProducts = (products, sort, order) => {
  const key = SORTABLE_FIELDS.includes(sort) ? sort : 'title';
  const direction = order === 'desc' ? -1 : 1;

  return [...products].sort((a, b) => {
    if (typeof a[key] === 'number' && typeof b[key] === 'number') {
      return (a[key] - b[key]) * direction;
    }
    return String(a[key]).localeCompare(String(b[key])) * direction;
  });
};

// Filter values usually come from the URL, so every value may arrive as a string.
export const filterProducts = (products, filters = {}) => {
  const { gender, tag, baseColor, size, search, sort, order, limit } = filters;

  let result = byGender(products, gender);
  result = byTag(result, tag);
  result = byColour(result, baseColor);
  result = bySize(result, size);
  result = bySearch(result, search);
  result = sortProducts(result, sort, order);

  const maximum = Number(limit);
  return maximum > 0 ? result.slice(0, maximum) : result;
};

export const collectTags = (products) =>
  [...new Set(products.flatMap((product) => product.tags ?? []))].sort();
