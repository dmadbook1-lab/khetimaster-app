import apiClient from './client';
import API_ENDPOINTS from './endpoints';

/*
 * {firstName, lastName, mobileNo, emailId?, address, city, state, pincode,
 *  farmSize, farmSizeUnit: 'Acres' | 'Hectares', previousCrop, nextCrop,
 *  farmField?, comment?}
 */
export const createSoilTestApi = async data =>
  (await apiClient.post(API_ENDPOINTS.SOIL_TESTS, data)).data;

export const getMySoilTestsApi = async () =>
  (await apiClient.get(API_ENDPOINTS.SOIL_TESTS_MINE)).data;

// Opening a pending test also lets the server check for a finished report.
export const getSoilTestApi = async id =>
  (await apiClient.get(API_ENDPOINTS.SOIL_TEST_BY_ID(id))).data;

export const refreshSoilTestApi = async id =>
  (await apiClient.post(API_ENDPOINTS.SOIL_TEST_REFRESH(id))).data;
