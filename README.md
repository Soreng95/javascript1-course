# JavaScript 1 — Rainy Days

![Rainy Days product list with filters](assets/readme/screenshot.jpg)

An online shop for Rainy Days, a fictional brand of outdoor jackets, built with vanilla
JavaScript and the [Noroff API](https://docs.noroff.dev/docs/v2/basic/rainy-days).

Live site: https://soreng95.github.io/javascript1-course/

## Description

This is my JavaScript 1 course assignment from the first year of Front-end Development at
Noroff. The products are fetched from `https://v2.api.noroff.dev/rainy-days` and rendered with
plain JavaScript modules, without frameworks or libraries.

- Product list with filtering by gender, colour and product type, free-text search and sorting,
  all kept in the URL so a filtered view can be shared
- Product page with size selection, quantity and related products
- Cart stored in `localStorage`, with quantities, totals and free shipping over a threshold
- Checkout that saves the order and shows an order confirmation
- Loading spinners, clear error messages and a "Try again" button whenever data is fetched

### Improvements since submission

- The products now come from the Noroff API, as the brief required, instead of a local backend
  I had built myself. Filtering and sorting moved into the browser, and orders are stored in
  `localStorage` because the API has no order endpoint.
- The site is deployed to GitHub Pages, so it works without running anything locally.

## Built With

- HTML
- CSS
- JavaScript (ES modules)
- [Noroff API v2](https://docs.noroff.dev/docs/v2/basic/rainy-days)

## Getting Started

### Installing

1. Clone the repo:

   ```bash
   git clone https://github.com/Soreng95/javascript1-course.git
   ```

2. There are no dependencies to install.

### Running

Serve the repository root with any static server, for example the Live Server extension in
VS Code, or:

```bash
python3 -m http.server 5500
```

Then open http://localhost:5500/index.html. GitHub Pages publishes the `main` branch from the
repository root, so every push to `main` is live within a minute.

## Technical documentation

### JavaScript structure

```
js/
  env.js                 Environment detection, per-environment settings
  config.js              Values derived from the active environment
  routes.js              Every internal page URL in one place
  main.js                Shared bootstrap, exposes window.RainyDays
  api/
    endpoints.js         Every API path in one place
    http.js              get(), timeouts, ApiError
    schemas.js           Expected shape of every API response
    products.js          getProducts(filters), getProduct(id)
  lib/
    catalogue.js         Filtering, sorting and tag list for the product list
    types.js             Runtime type guards, assertions, shape validation
    dom.js               qs, qsa, el, clear, onReady
    format.js            formatPrice
    status.js            showLoading, showError, showEmpty, withStatus
  store/
    cart.js              localStorage basket, totals, subscribe()
    orders.js            createOrder(), getOrder() — orders kept in localStorage
  components/
    cart-badge.js        Live item count in the header
    product-card.js      One card in a product grid
    cart-view.js         Cart rows and totals, shared by cart and checkout
    suggestions.js       "You may like" grid
  pages/
    home.js              Grid, Carefully Selected and the mobile carousel
    products.js          Listing, filtering and sorting; also the category pages
    product.js           Detail view, size selection, add to cart
    cart.js              Cart page
    checkout.js          Checkout summary and order submission
    confirmation.js      Order receipt
```

### Environments

`js/env.js` picks the environment from the hostname: `localhost` and `127.0.0.1` resolve to
`local`, anything else to `production`. Both use the Noroff API; they differ in request timeout
and debug flag.

Override it without editing code by loading any page with `?env=production` or `?env=local`.
The choice is remembered in `localStorage`, so you only pass it once. From the console:

```js
RainyDays.env.setEnvironment("production");
RainyDays.env.clearEnvironmentOverride();
```

### Globals

`main.js` runs on every page and exposes everything under `window.RainyDays`, so the modules are
reachable from any script and from the browser console:

```
RainyDays.env        ENV, isLocal(), isProduction(), setEnvironment()
RainyDays.http       get, ApiError
RainyDays.endpoints  ENDPOINTS, toAbsoluteUrl()
RainyDays.api        products
RainyDays.cart       the basket store
RainyDays.orders     placed orders
RainyDays.types      guards, assertions, shape validation
RainyDays.format     price and amount formatting
RainyDays.routes     internal page URLs
```

Inside your own modules prefer a normal `import` over the global; the namespace exists for
console debugging and for scripts that are not modules.

### HTTP

`js/api/http.js` exports `get()`. It takes an endpoint from `js/api/endpoints.js`, never a
hand-written URL, and returns the `data` property that every Noroff API response is wrapped in.

```js
import { ENDPOINTS } from "../api/endpoints.js";
import { get } from "../api/http.js";

const products = await get(ENDPOINTS.products.list());
```

Every call has a timeout, turns non-2xx responses into an `ApiError` carrying `status` and
`body`, and converts network failures into a message safe to show a user. A malformed or unknown
product id (400 or 404 from the API) is shown as "We could not find what you were looking for."

### Type checking

`js/lib/types.js` replaces the compile-time safety TypeScript would give.

**Guards** return a boolean: `isString`, `isNonEmptyString`, `isNumber`, `isInteger`,
`isPositiveNumber`, `isBoolean`, `isArray`, `isArrayOf`, `isObject`, `isFunction`, `isNullish`,
`isOneOf`, `isEmail`, `isUrl`, `typeOf`.

**Assertions** return the value or throw a `ValidationError` naming the field:

```js
import { assertInteger } from "../lib/types.js";

assertInteger(quantity, "quantity");
```

**Fallbacks** never throw: `ensureString(value, '')`, `ensureNumber(value, 0)`, `ensureArray`,
`ensureBoolean`, `ensureObject`.

**Shapes** validate whole objects, including nested ones, and report the exact path that failed
(`products[0].image.url must be a string, received number`):

```js
import { field, optional, shapeOf, validateShape } from "../lib/types.js";

const SHAPE = {
  id: field.nonEmptyString,
  quantity: field.integer,
  image: shapeOf({ url: field.string }),
  note: optional(field.string),
};

validateShape(value, SHAPE, "orderLine");
```

`js/api/schemas.js` applies this to every API response. If the server ever returns a product
without a price, or a string where a number belongs, the call rejects with an `ApiError` instead
of leaking bad data into the page.

#### Loading and error states

`withStatus` wraps any async call and renders the spinner, then either clears it or shows an
error with a retry button:

```js
import { withStatus } from "../lib/status.js";
import { getProducts } from "../api/products.js";

const grid = document.querySelector("[data-product-grid]");

const load = async () => {
  const products = await withStatus(
    grid,
    () => getProducts({ gender: "Female" }),
    {
      loadingMessage: "Loading products",
      onRetry: load,
    },
  );

  if (!products) return;
  render(grid, products);
};

load();
```

#### Cart

```js
import {
  addItem,
  getItems,
  getCount,
  subscribe,
} from "../store/cart.js";

addItem(product, { size: "M", quantity: 2 });
subscribe((items) => console.log(items.length));
```

State lives in `localStorage` under `rainy-days.cart.v1`, survives navigation, and syncs across
open tabs.

#### Orders

The Noroff API has no order endpoint, so `js/store/orders.js` keeps placed orders in
`localStorage` under `rainy-days.orders.v1`. Checkout calls `createOrder(getItems(), email)`,
clears the cart and redirects to `checkout/confirmation/?order=<id>`, where `getOrder(id)` reads
the order back and validates its shape.

### DOM hooks

Render targets are marked with data attributes so the markup and the JavaScript stay decoupled.

| Page                               | Hook                                                                                               |
| ---------------------------------- | -------------------------------------------------------------------------------------------------- |
| `index.html`                       | `data-product-grid`, `data-featured-list`, `data-featured-carousel`                                |
| `products/index.html`              | `data-product-grid`, `data-favorites-grid`, `data-filters`, `data-filter`, `data-sort`             |
| `category/*.html`                  | the same, plus `data-gender` on the grid to lock the category                                      |
| `product/index.html`               | `data-product-detail`, `data-product-image`, `data-sizes`, `data-add-to-cart`, `data-related-grid` |
| `cart-page/index.html`             | `data-cart-list`, `data-cart-totals`, `data-suggestions-grid`                                      |
| `checkout/index.html`              | `data-checkout-form`, `data-checkout-list`, `data-checkout-totals`, `data-pay`                     |
| `checkout/confirmation/index.html` | `data-order-id`, `data-order-shipping`, `data-order-total`                                         |
| every page                         | `data-cart-link`                                                                                   |

### Adding a page module

1. Create `js/pages/<page>.js`.
2. Import `../main.js` first so the shared bootstrap runs.
3. Point the page at it: `<script type="module" src="../js/pages/<page>.js"></script>`,
   replacing the existing `main.js` tag.

### Pages

| Page                                 | Module                                             |
| ------------------------------------ | -------------------------------------------------- |
| `index.html`                         | `js/pages/home.js`                                 |
| `products/index.html`                | `js/pages/products.js`                             |
| `category/mens-clothing.html`        | `js/pages/products.js` with `data-gender="Male"`   |
| `category/womens-clothing.html`      | `js/pages/products.js` with `data-gender="Female"` |
| `product/index.html`                 | `js/pages/product.js`, reads `?id=`                |
| `cart-page/index.html`               | `js/pages/cart.js`                                 |
| `checkout/index.html`                | `js/pages/checkout.js`                             |
| `checkout/confirmation/index.html`   | `js/pages/confirmation.js`, reads `?order=`        |
| `terms/`, `privacy/`, `coming-soon/` | static, `js/main.js` only                          |

### Filtering

The products page keeps its filters in the query string, so a filtered view can be shared and
survives a reload:

```
products/?gender=Male&baseColor=Black&sort=discountedPrice&order=asc
```

The nav Search icon points at the products page, where a free-text `search` field sits beside the
dropdowns. It is debounced and filters on title and description through the same query string.

The Noroff API has no query parameters for filtering, so the full list (twelve products) is
fetched once and filtered and sorted in the browser by `js/lib/catalogue.js`. Colour and tag
options are read from the products at startup rather than written into the markup.
A category page sets `data-gender` on its grid; that preset is merged over the query string, so
the category cannot be filtered away.

## Use of AI

AI assistance was used in three places on this project:

- **Terms & Conditions and Privacy Policy** — the body text on `terms/index.html` and
  `privacy/index.html` was generated by an AI language model. Both pages carry a visible note
  saying so. The course brief permits AI-generated content for these pages with citation.
- **This README** — drafted with AI assistance, then reviewed and corrected against the code.
- **`js/lib/dom.js`** — AI was used to explain how the DOM APIs fit together and to produce the
  first version of the `el` element factory. The code was reviewed line by line before it was
  kept.

## Known limitations

- Orders live in the browser's `localStorage`, so an order is only visible in the browser it was
  placed in.
- The specification table and the star rating on the product page are static design elements.
  The API carries no data for them.

## Contributing

This is a personal course project, so I am not looking for contributions. Feedback is welcome
as an issue in this repository.

## Contact

[My GitHub profile](https://github.com/Soreng95)

[My LinkedIn page](https://www.linkedin.com/in/emilsoreng/)
