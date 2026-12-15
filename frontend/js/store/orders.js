import { ORDERS_STORAGE_KEY } from '../config.js';
import { field, optional, validateShape } from '../lib/types.js';

// The Noroff API has no order endpoint, so a placed order is kept in localStorage.
// The confirmation page reads it back by its id.

const ORDER_SHAPE = {
  id: field.nonEmptyString,
  items: field.array,
  itemCount: field.integer,
  total: field.number,
  email: optional(field.email),
  createdAt: field.nonEmptyString,
};

const roundPrice = (value) => Math.round(value * 100) / 100;

const createId = () => `RD-${Date.now().toString(36).toUpperCase()}`;

const readAll = () => {
  try {
    const raw = window.localStorage.getItem(ORDERS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

export const createOrder = (cartItems, email) => {
  const order = {
    id: createId(),
    items: cartItems,
    itemCount: cartItems.reduce((total, item) => total + item.quantity, 0),
    total: roundPrice(cartItems.reduce((total, item) => total + item.price * item.quantity, 0)),
    ...(email ? { email } : {}),
    createdAt: new Date().toISOString(),
  };

  try {
    window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify({ ...readAll(), [order.id]: order }));
  } catch {
    throw new Error('We could not save your order in this browser. Please try again.');
  }

  return order;
};

export const getOrder = (id) => {
  const order = readAll()[id];

  if (!order) {
    throw new Error('We could not find that order. It may have been placed in another browser.');
  }

  try {
    return validateShape(order, ORDER_SHAPE, 'order');
  } catch {
    throw new Error('This order could not be read. Please contact us if you need help with it.');
  }
};
