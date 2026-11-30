import apiClient from './client';

/*
 * Agri products shop. Cart calls return the whole cart:
 * { items, unavailableItems, totalItems, mrpTotal, savings, subtotal,
 *   deliveryFee, total, shipments, freeDeliveryThreshold }
 */
const BASE = '/api/agri-products';

const body = request => request.then(response => response.data);

export const getAgriMetaApi = () => body(apiClient.get(`${BASE}/meta`));

export const getAgriProductsApi = params =>
  body(apiClient.get(`${BASE}/products`, { params }));

export const getAgriProductApi = id =>
  body(apiClient.get(`${BASE}/products/${id}`));

export const getAgriCartApi = () => body(apiClient.get(`${BASE}/cart`));

export const addToAgriCartApi = payload =>
  body(apiClient.post(`${BASE}/cart`, payload));

export const updateAgriCartItemApi = (itemId, quantity) =>
  body(apiClient.put(`${BASE}/cart/${itemId}`, { quantity }));

export const removeAgriCartItemApi = itemId =>
  body(apiClient.delete(`${BASE}/cart/${itemId}`));

export const clearAgriCartApi = () => body(apiClient.delete(`${BASE}/cart`));

export const placeAgriOrderApi = deliveryAddress =>
  body(apiClient.post(`${BASE}/orders`, { deliveryAddress }));

export const getAgriOrdersApi = params =>
  body(apiClient.get(`${BASE}/orders`, { params }));

export const getAgriOrderApi = id => body(apiClient.get(`${BASE}/orders/${id}`));

export const cancelAgriOrderApi = (id, reason) =>
  body(apiClient.put(`${BASE}/orders/${id}/cancel`, { reason }));

export const reviewAgriItemApi = (orderId, itemId, review) =>
  body(apiClient.post(`${BASE}/orders/${orderId}/items/${itemId}/review`, review));
