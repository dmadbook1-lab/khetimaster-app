/*
|--------------------------------------------------------------------------
| DAIRY RULES
|--------------------------------------------------------------------------
|
| Keep in sync with the backend's data/dairyOptions.js. Pure data, no
| React Native imports.
|
*/

// category -> the units it can be sold in (the first is the default)
export const DAIRY_CATEGORIES = {
  milk: ['litre', 'packet'],
  curd: ['kg', 'packet'],
  buttermilk: ['litre', 'packet'],
  ghee: ['kg', 'litre', 'packet'],
  butter: ['kg', 'packet'],
  paneer: ['kg', 'packet'],
  cheese: ['kg', 'packet'],
  khoa: ['kg', 'packet'],
  other: ['kg', 'litre', 'packet'],
};

export const DAIRY_CATEGORY_KEYS = Object.keys(DAIRY_CATEGORIES);

export const UNIT_STEPS = { litre: 0.5, kg: 0.25, packet: 1 };

export const MILK_TYPES = ['cow', 'buffalo', 'goat', 'mixed'];

export const SELLER_TYPES = ['farmer', 'dairy_farm', 'cooperative', 'shop'];

export const MAX_PRODUCT_IMAGES = 4;

export const unitsFor = category => DAIRY_CATEGORIES[category] || ['kg'];

export const stepFor = unit => UNIT_STEPS[unit] || 1;

export const isStep = (quantity, unit) =>
  Number.isInteger(Number(quantity) / stepFor(unit));

// the smallest quantity a buyer can order now
export const lowestOrder = product =>
  Math.min(product.minOrder || stepFor(product.unit), product.stock);

/*
 * The next quantity up or down, kept between the minimum order and the
 * stock.
 */
export const nextQuantity = (current, direction, product) => {
  const value = current + direction * stepFor(product.unit);
  return Math.min(product.stock, Math.max(lowestOrder(product), value));
};

export const PHONE_PATTERN = /^(\+91)?[6-9]\d{9}$/;

export const normalizePhone = value => String(value || '').replace(/[\s-]/g, '');

// delivery charge one shop adds, matching the server
export const deliveryFeeFor = (seller, subtotal, fulfilment) => {
  if (fulfilment !== 'DELIVERY') return 0;
  if (seller.freeDeliveryAbove && subtotal >= seller.freeDeliveryAbove) return 0;
  return seller.deliveryFee || 0;
};
