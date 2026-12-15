import { REQUEST_TIMEOUT_MS } from '../config.js';
import { toAbsoluteUrl } from './endpoints.js';
import { ValidationError, isFunction, isNonEmptyString, isObject } from '../lib/types.js';

export class ApiError extends Error {
  constructor(message, status = 0, body = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

const NETWORK_MESSAGE =
  'Could not reach the Rainy Days API. Check your internet connection, then try again.';

const TIMEOUT_MESSAGE = 'The request took too long to respond. Please try again.';

const readBody = async (response) => {
  const text = await response.text();
  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};

// The Noroff API answers 400 for a malformed product id and 404 for an unknown one.
// To the shopper both mean the same thing, so they share one friendly message.
const messageFor = (response) => {
  if (response.status === 400 || response.status === 404) {
    return 'We could not find what you were looking for.';
  }

  return `Something went wrong (${response.status}). Please try again.`;
};

export const get = async (endpoint, { validate } = {}) => {
  if (!isNonEmptyString(endpoint)) {
    throw new ValidationError('endpoint must be a non-empty string', { field: 'endpoint' });
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const url = toAbsoluteUrl(endpoint);

  try {
    const response = await fetch(url, { signal: controller.signal });

    const payload = await readBody(response);

    if (!response.ok) {
      throw new ApiError(messageFor(response), response.status, payload);
    }

    // Every Noroff API response wraps the result in a data property
    const data = isObject(payload) ? payload.data : undefined;

    if (isFunction(validate)) return validate(data);

    return data;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof ValidationError) {
      throw new ApiError(
        'The server returned data in an unexpected format. Please try again later.',
        0,
        error.message,
      );
    }
    if (error.name === 'AbortError') throw new ApiError(TIMEOUT_MESSAGE);
    throw new ApiError(NETWORK_MESSAGE);
  } finally {
    clearTimeout(timeoutId);
  }
};
