/*
 * Google Places API (New): address autocomplete + place coordinates.
 */
import { GOOGLE_MAPS_API_KEY } from '@env';

const BASE_URL = 'https://places.googleapis.com/v1';
const BIAS_RADIUS_METERS = 50000;

/*
 * One session token covers the keystrokes of a search plus the final
 * details call, so Google bills them together as one session.
 */
export const createSessionToken = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

const request = async (url, { headers, ...options }) => {
  if (!GOOGLE_MAPS_API_KEY) {
    throw new Error('GOOGLE_MAPS_API_KEY is not set');
  }

  const response = await fetch(url, {
    ...options,
    headers: { ...headers, 'X-Goog-Api-Key': GOOGLE_MAPS_API_KEY },
  });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data?.error?.message || `Places error ${response.status}`);
  }

  return data;
};

export const fetchPlaceSuggestions = async ({
  input,
  sessionToken,
  language,
  origin,
  signal,
}) => {
  const body = {
    input,
    sessionToken,
    languageCode: language,
    regionCode: 'in',
    includedRegionCodes: ['in'],
  };

  const latitude = Number(origin?.latitude);
  const longitude = Number(origin?.longitude);

  // Rank places near the farmer first (a bias, not a restriction).
  if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
    body.locationBias = {
      circle: {
        center: { latitude, longitude },
        radius: BIAS_RADIUS_METERS,
      },
    };
  }

  const data = await request(`${BASE_URL}/places:autocomplete`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });

  return (data.suggestions || [])
    .map(item => item.placePrediction)
    .filter(Boolean)
    .map(prediction => ({
      placeId: prediction.placeId,
      title:
        prediction.structuredFormat?.mainText?.text ||
        prediction.text?.text ||
        '',
      subtitle: prediction.structuredFormat?.secondaryText?.text || '',
    }));
};

export const fetchPlaceLocation = async ({
  placeId,
  sessionToken,
  language,
}) => {
  const query = `sessionToken=${encodeURIComponent(
    sessionToken,
  )}&languageCode=${encodeURIComponent(language)}`;

  const data = await request(
    `${BASE_URL}/places/${encodeURIComponent(placeId)}?${query}`,
    { headers: { 'X-Goog-FieldMask': 'location,viewport' } },
  );

  if (!data.location) {
    throw new Error('Place has no location');
  }

  return {
    latitude: data.location.latitude,
    longitude: data.location.longitude,
    viewport: data.viewport || null,
  };
};
