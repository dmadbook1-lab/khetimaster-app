import apiClient from './client';

const BASE = '/api/dairy';

const data = request => request.then(response => response.data);

const clean = params =>
  Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== null && value !== '',
    ),
  );

/* SELLER */
export const getMyDairySellerApi = () => data(apiClient.get(`${BASE}/seller/me`));
export const registerDairySellerApi = body => data(apiClient.post(`${BASE}/seller`, body));
export const updateDairySellerApi = body => data(apiClient.put(`${BASE}/seller/me`, body));
export const setDairyShopOpenApi = isOpen =>
  data(apiClient.patch(`${BASE}/seller/me/availability`, { isOpen }));
export const getDairyShopApi = id => data(apiClient.get(`${BASE}/sellers/${id}`));

/* PRODUCTS */
export const getDairyProductsApi = (params = {}) =>
  data(apiClient.get(`${BASE}/products`, { params: clean(params) }));
export const getMyDairyProductsApi = () => data(apiClient.get(`${BASE}/products/mine`));
export const getDairyProductApi = id => data(apiClient.get(`${BASE}/products/${id}`));
export const createDairyProductApi = body => data(apiClient.post(`${BASE}/products`, body));
export const updateDairyProductApi = (id, body) =>
  data(apiClient.put(`${BASE}/products/${id}`, body));
export const deleteDairyProductApi = id => data(apiClient.delete(`${BASE}/products/${id}`));

/* CART */
export const getDairyCartApi = () => data(apiClient.get(`${BASE}/cart`));
export const addDairyCartApi = (productId, quantity) =>
  data(apiClient.post(`${BASE}/cart`, { productId, quantity }));
export const updateDairyCartApi = (productId, quantity) =>
  data(apiClient.put(`${BASE}/cart/${productId}`, { quantity }));
export const removeDairyCartApi = productId =>
  data(apiClient.delete(`${BASE}/cart/${productId}`));

/* ORDERS */
export const placeDairyOrderApi = body => data(apiClient.post(`${BASE}/orders`, body));
export const getDairyOrdersApi = params =>
  data(apiClient.get(`${BASE}/orders`, { params: clean(params) }));
export const getDairyOrderApi = id => data(apiClient.get(`${BASE}/orders/${id}`));
export const setDairyOrderStatusApi = (id, status, reason) =>
  data(apiClient.patch(`${BASE}/orders/${id}/status`, { status, reason }));
export const cancelDairyOrderApi = id => data(apiClient.put(`${BASE}/orders/${id}/cancel`, {}));
export const reviewDairyOrderApi = (id, body) =>
  data(apiClient.post(`${BASE}/orders/${id}/review`, body));
