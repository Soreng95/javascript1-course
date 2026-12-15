import { field, optional, shapeOf, validateList, validateShape } from '../lib/types.js';

export const IMAGE_SHAPE = {
  url: field.string,
  alt: field.string,
};

export const PRODUCT_SHAPE = {
  id: field.nonEmptyString,
  title: field.nonEmptyString,
  description: field.string,
  gender: field.string,
  sizes: field.stringArray,
  baseColor: field.string,
  price: field.number,
  discountedPrice: field.number,
  onSale: field.boolean,
  image: shapeOf(IMAGE_SHAPE),
  tags: optional(field.stringArray),
  favorite: optional(field.boolean),
};

export const parseProduct = (value) => validateShape(value, PRODUCT_SHAPE, 'product');

export const parseProductList = (value) => validateList(value, PRODUCT_SHAPE, 'products');
