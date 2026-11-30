import i18n from 'i18next';

const CATEGORY_KEYS = {
  seeds: 'agriShop.categorySeeds',
  fertilizers: 'agriShop.categoryFertilizers',
  pesticides: 'agriShop.categoryPesticides',
  tools: 'agriShop.categoryTools',
  irrigation: 'agriShop.categoryIrrigation',
  organic: 'agriShop.categoryOrganic',
  animal_feed: 'agriShop.categoryAnimalFeed',
  other: 'agriShop.categoryOther',
};

export const categoryLabel = key =>
  CATEGORY_KEYS[key] ? i18n.t(CATEGORY_KEYS[key]) : key;

const STATUS_KEYS = {
  PENDING: 'agriShop.statusPending',
  CONFIRMED: 'agriShop.statusConfirmed',
  DISPATCHED: 'agriShop.statusDispatched',
  OUT_FOR_DELIVERY: 'agriShop.statusOutForDelivery',
  DELIVERED: 'agriShop.statusDelivered',
  CANCELLED: 'agriShop.statusCancelled',
};

export const orderStatusLabel = status =>
  STATUS_KEYS[status] ? i18n.t(STATUS_KEYS[status]) : status;
