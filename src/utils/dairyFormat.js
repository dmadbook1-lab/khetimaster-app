import i18n from 'i18next';

import {
  MAX_PRODUCT_IMAGES,
  PHONE_PATTERN,
  isStep,
  normalizePhone,
  stepFor,
  unitsFor,
} from './dairyData';
import { formatRupees } from './marketFormat';

const t = (key, vars) => i18n.t(key, vars);

export const categoryLabel = category =>
  category ? t(`dairy.categories.${category}`) : '';

export const milkTypeLabel = type => (type ? t(`dairy.milkTypes.${type}`) : '');

export const sellerTypeLabel = type =>
  type ? t(`dairy.sellerTypes.${type}`) : '';

// "litre", or for packets "500 ml packet"
export const unitLabel = (unit, packSize) =>
  unit === 'packet' && packSize
    ? t('dairy.units.packetOf', { size: packSize })
    : t(`dairy.units.${unit}`);

const trimNumber = value => String(Math.round(Number(value) * 100) / 100);

export const formatDairyQuantity = (quantity, unit, packSize) =>
  // "1 × 500 ml packet": without the sign it reads as 1500 ml
  unit === 'packet' && packSize
    ? `${trimNumber(quantity)} × ${unitLabel(unit, packSize)}`
    : `${trimNumber(quantity)} ${unitLabel(unit, packSize)}`;

export const formatDairyPrice = product =>
  `${formatRupees(product.price)} / ${unitLabel(product.unit, product.packSize)}`;

export const shopPlace = seller =>
  [seller?.location?.village, seller?.location?.district]
    .filter(Boolean)
    .join(', ');

export const ORDER_STATUS_META = {
  PENDING: { color: '#B7791F', bg: '#FFF6E0' },
  CONFIRMED: { color: '#2563EB', bg: '#EAF1FF' },
  OUT_FOR_DELIVERY: { color: '#7C3AED', bg: '#F3EEFF' },
  READY_FOR_PICKUP: { color: '#7C3AED', bg: '#F3EEFF' },
  COMPLETED: { color: '#159447', bg: '#EAF7EF' },
  CANCELLED: { color: '#B42318', bg: '#FDECEA' },
};

export const orderStatusLabel = (status, order) =>
  status === 'CANCELLED' && order?.cancelledBy === 'SELLER'
    ? t('dairy.status.REJECTED')
    : t(`dairy.status.${status}`);

export const orderStatusMeta = order => ({
  ...ORDER_STATUS_META[order.status],
  label: orderStatusLabel(order.status, order),
});

// the steps an order goes through, for the progress list
export const orderSteps = order => [
  'PENDING',
  'CONFIRMED',
  order.fulfilment === 'DELIVERY' ? 'OUT_FOR_DELIVERY' : 'READY_FOR_PICKUP',
  'COMPLETED',
];

/*
 * A server or network failure in the farmer's language. The server sends
 * a code with the values its sentence needs.
 */
export const toDairyFailure = error => ({
  message: error?.response?.data?.message || error?.message || '',
  // "network" only when a request went out and nothing came back
  code:
    error?.response?.data?.code ||
    (!error?.response && error?.request ? 'network' : null),
  params: error?.response?.data?.params || null,
  fromServer: Boolean(error?.response?.data?.message),
});

export const dairyErrorText = failure => {
  const key = failure?.code ? `dairy.errors.${failure.code}` : '';

  if (key && i18n.exists(key)) {
    const params = failure.params || {};

    return t(key, {
      ...params,
      unit: params.unit ? unitLabel(params.unit) : '',
    });
  }

  // an unexpected app error has no useful message for the user
  return failure?.message && failure.fromServer
    ? failure.message
    : t('common.please_try_again');
};

const fail = (code, vars) => t(`dairy.errors.${code}`, vars);

const blank = value => String(value ?? '').trim() === '';

const inRange = (value, min, max) => {
  const number = Number(value);
  return !blank(value) && Number.isFinite(number) && number >= min && number <= max;
};

const optionalRange = (value, min, max) => blank(value) || inRange(value, min, max);

/* SELLER REGISTRATION (mirrors readSellerProfile on the server) */

export const validateSellerForm = form => {
  if (form.businessName.trim().length < 3) return fail('business_name');
  if (!form.ownerName.trim()) return fail('owner_name');
  if (!PHONE_PATTERN.test(normalizePhone(form.phoneNumber))) return fail('phone');
  if (!form.sellerType) return fail('seller_type');

  const fssai = String(form.fssaiNumber || '').replace(/\s/g, '');
  if (fssai && !/^\d{14}$/.test(fssai)) return fail('fssai');

  if (!form.location.district.trim()) return fail('district');

  const pincode = form.location.pincode.trim();
  if (pincode && !/^\d{6}$/.test(pincode)) return fail('pincode');

  if (!form.pickupAvailable && !form.deliveryAvailable) {
    return fail('fulfilment_required');
  }

  if (
    form.deliveryAvailable &&
    !(
      optionalRange(form.deliveryFee, 0, 100000) &&
      optionalRange(form.freeDeliveryAbove, 0, 100000)
    )
  ) {
    return fail('delivery_fee');
  }

  if (!optionalRange(form.minOrderAmount, 0, 100000)) {
    return fail('min_order_amount');
  }

  return null;
};

/* PRODUCT FORM (mirrors readProduct on the server) */

export const validateProductForm = (form, { isCreate = true } = {}) => {
  if (!form.category) return fail('category');
  if (!unitsFor(form.category).includes(form.unit)) return fail('unit');
  if (!form.milkType && form.category !== 'other') return fail('milk_type');
  if (form.name.trim().length < 2) return fail('product_name');
  if (form.unit === 'packet' && !form.packSize.trim()) return fail('pack_size');
  if (!inRange(form.price, 1, 100000)) return fail('price');

  if (!inRange(form.stock, 0, 100000) || (isCreate && Number(form.stock) === 0)) {
    return fail('stock');
  }

  const step = { step: stepFor(form.unit), unit: unitLabel(form.unit) };

  if (!isStep(form.stock, form.unit)) return fail('quantity_step', step);

  if (!blank(form.minOrder)) {
    if (!inRange(form.minOrder, stepFor(form.unit), 100000)) return fail('min_order');
    if (!isStep(form.minOrder, form.unit)) return fail('quantity_step', step);
  }

  if (
    !blank(form.shelfLifeDays) &&
    !(inRange(form.shelfLifeDays, 1, 730) && Number.isInteger(Number(form.shelfLifeDays)))
  ) {
    return fail('shelf_life');
  }

  if ((form.images || []).length > MAX_PRODUCT_IMAGES) {
    return fail('images', { count: MAX_PRODUCT_IMAGES });
  }

  return null;
};

const optionalNumber = value => (blank(value) ? null : Number(value));

/*
 * includeStock: false when the seller did not touch the stock while
 * editing, so a price change never undoes stock an order just reserved.
 */
export const buildProductPayload = (form, { includeStock = true } = {}) => ({
  category: form.category,
  unit: form.unit,
  milkType: form.milkType || null,
  name: form.name.trim(),
  packSize: form.unit === 'packet' ? form.packSize.trim() : '',
  description: (form.description || '').trim(),
  price: Number(form.price),
  ...(includeStock && { stock: Number(form.stock) }),
  minOrder: optionalNumber(form.minOrder),
  shelfLifeDays: optionalNumber(form.shelfLifeDays),
  images: form.images || [],
});
