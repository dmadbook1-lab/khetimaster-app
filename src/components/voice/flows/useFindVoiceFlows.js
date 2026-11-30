import { useMemo } from 'react';
import { useStore } from 'react-redux';

import { useLocation } from '../../../context/LocationContext';
import { getNurseryPlantsApi } from '../../../api/nurseryApi';
import { getMarketListingsApi } from '../../../api/marketApi';
import { getMandiRatesApi } from '../../../api/mandiApi';
import { addToNurseryCart } from '../../../redux/slices/nurseryCartSlice';
import { NURSERY_ROUTES } from '../../../constants/nurseryRoutes';
import { MARKET_ROUTES } from '../../../constants/marketRoutes';
import { WAREHOUSE_ROUTES } from '../../../constants/warehouseRoutes';
import {
  filterWarehouses,
  sortWarehouses,
  withDistances,
} from '../../../utils/warehouseData';
import { formatRupees } from '../../../utils/marketFormat';
import { MANDI_ROUTES } from '../../../constants/mandiRoutes';
import { fetchMandiCrops } from '../../../redux/slices/mandiSlice';
import { scopeParams } from '../../../utils/mandiFormat';
import { findMandiCrop } from '../../../utils/voiceMandiCrop';
import { findLivestockInSpeech } from '../../../utils/voiceIntentMatcher';
import {
  apiMessage,
  t,
  useVoiceLanguage,
  vOpt,
} from './flowHelpers';

/*
 * Voice flows for the buy / look-up screens: nursery, trade and warehouses.
 * They ask what the farmer is looking for, read the best matches and
 * either add to the cart (nursery) or open the one that was picked.
 */

const queryStep = (key, titleKey, promptKey) => ({
  key,
  title: t(titleKey),
  type: 'text',
  optional: true,
  defaultValue: '',
  prompt: () => t(promptKey),
  label: value => value,
});

/* NURSERY: say a plant -> pick -> how many -> add to cart */

export function useNurseryVoiceFlow(navigation) {
  const language = useVoiceLanguage();
  const store = useStore();

  return useMemo(
    () => ({
      id: 'nursery',
      title: t('voiceFlow.nursery.title'),

      steps: [
        queryStep(
          'query',
          'voiceFlow.nursery.search',
          'voiceFlow.nursery.askQuery',
        ),
        {
          key: 'plant',
          title: t('voiceFlow.nursery.plant'),
          type: 'choice',
          readOptions: true,
          emptyGoTo: 'query',
          emptyPrompt: () => t('voiceFlow.nursery.noPlants'),
          options: async answers => {
            const response = await getNurseryPlantsApi({
              search: answers.query,
              excludeMine: 'true',
              limit: 5,
            });
            return (response?.data || [])
              .filter(plant => Number(plant.quantity) > 0)
              .map(plant => ({
                value: plant,
                label: plant.name,
                spoken: `${plant.name}, ${formatRupees(plant.price)}`,
              }));
          },
          prompt: () => t('voiceFlow.nursery.askPlant'),
          label: plant => plant.name,
        },
        {
          key: 'quantity',
          title: t('voiceFlow.nursery.quantity'),
          type: 'number',
          min: 1,
          max: 1000,
          optional: true,
          defaultValue: 1,
          prompt: () => t('voiceFlow.nursery.askQuantity'),
        },
      ],

      summary: answers =>
        t('voiceFlow.nursery.summary', {
          count: answers.quantity,
          name: answers.plant.name,
          amount: Math.round(answers.plant.price * answers.quantity),
        }),

      submit: async answers => {
        const quantity = Math.min(
          Number(answers.quantity) || 1,
          Number(answers.plant.quantity) || 1,
        );

        try {
          await store
            .dispatch(
              addToNurseryCart({ plantId: answers.plant._id, quantity }),
            )
            .unwrap();

          return {
            ok: true,
            message: t('voiceFlow.nursery.success', {
              name: answers.plant.name,
            }),
            doneLabel: t('voiceFlow.openCart'),
            onDone: () => navigation.navigate(NURSERY_ROUTES.CART),
          };
        } catch (failure) {
          return {
            ok: false,
            message: apiMessage(failure, t('voiceFlow.failed')),
          };
        }
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [language, navigation, store],
  );
}

/* TRADE (market): say what you want -> pick -> open it */

export function useMarketVoiceFlow(navigation) {
  const language = useVoiceLanguage();

  return useMemo(
    () => ({
      id: 'market',
      title: t('voiceFlow.market.title'),
      noConfirm: true,

      steps: [
        queryStep(
          'query',
          'voiceFlow.market.search',
          'voiceFlow.market.askQuery',
        ),
        {
          key: 'listing',
          title: t('voiceFlow.market.listing'),
          type: 'choice',
          readOptions: true,
          emptyGoTo: 'query',
          emptyPrompt: () => t('voiceFlow.market.noListings'),
          options: async answers => {
            // listing titles can be in any language, so a spoken animal
            // searches by category instead of by words
            const animal = findLivestockInSpeech(answers.query || '');
            const response = await getMarketListingsApi({
              ...(animal
                ? { kind: 'LIVESTOCK', category: animal.category }
                : { search: answers.query }),
              limit: 5,
            });
            return (response?.listings || []).map(listing => ({
              value: listing,
              label: listing.title,
              // for animals the price helps tell similar listings apart
              spoken:
                listing.kind === 'LIVESTOCK'
                  ? `${listing.title}, ${formatRupees(listing.pricePerUnit)}`
                  : listing.title,
            }));
          },
          prompt: () => t('voiceFlow.market.askListing'),
          label: listing => listing.title,
        },
      ],

      summary: () => '',

      submit: async answers => ({
        ok: true,
        message: t('voiceFlow.market.opening', {
          name: answers.listing.title,
        }),
        doneLabel: t('voiceFlow.open'),
        onDone: () =>
          navigation.navigate(MARKET_ROUTES.LISTING_DETAILS, {
            listingId: answers.listing._id,
          }),
      }),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [language, navigation],
  );
}

/* MANDI RATES: say a crop -> hear today's price -> open its markets */

// crops offered as tap answers before anything is said
const MANDI_QUICK_CROPS = [
  'onion', 'tomato', 'potato', 'soybean', 'cotton', 'wheat', 'tur', 'chana',
];

export function useMandiVoiceFlow(navigation) {
  const language = useVoiceLanguage();
  const store = useStore();

  return useMemo(() => {
    const loadCrops = async () => {
      if (!store.getState().mandi.crops.length) {
        await store.dispatch(fetchMandiCrops());
      }
      return store.getState().mandi.crops;
    };

    // filled by the step's options(), read by parse()
    let crops = [];

    /*
     * The farmer's district first, then the state, then all India, so a
     * crop that was not traded nearby today still gets an answer.
     */
    const findPrice = async cropId => {
      const location = store.getState().mandi.location;
      const scopes = [
        scopeParams('district', location),
        scopeParams('state', location),
        {},
      ];
      const tried = new Set();

      for (const scope of scopes) {
        const key = JSON.stringify(scope);
        if (tried.has(key)) continue;
        tried.add(key);

        const response = await getMandiRatesApi({
          crop: cropId,
          ...scope,
          limit: 1,
        });
        const price = response?.summary?.averageModalPrice;

        if (price > 0) {
          return {
            price,
            isToday: response.isToday,
            place: scope.district || scope.state || t('mandiHome.allIndia'),
          };
        }
      }

      return null;
    };

    return {
      id: 'mandi',
      title: t('voiceFlow.mandi.title'),
      noConfirm: true,

      steps: [
        {
          key: 'crop',
          title: t('voiceFlow.mandi.crop'),
          type: 'custom',
          options: async () => {
            crops = await loadCrops();
            const recent = store.getState().mandi.recentCrops.map(c => c.id);
            const ids = [...new Set([...recent, ...MANDI_QUICK_CROPS])];

            return ids
              .map(id => crops.find(crop => crop.id === id))
              .filter(Boolean)
              .slice(0, 8)
              .map(crop => ({ value: crop, label: vOpt(crop.name) }));
          },
          emptyPrompt: () => t('voiceFlow.mandi.noCrops'),
          parse: text => findMandiCrop(text, crops, vOpt),
          prompt: () => t('voiceFlow.mandi.askCrop'),
          label: crop => vOpt(crop.name),
        },
      ],

      summary: () => '',

      submit: async ({ crop }) => {
        const name = vOpt(crop.name);
        const openCrop = () =>
          navigation.navigate(MANDI_ROUTES.CROP, {
            cropId: crop.id,
            cropName: crop.name,
          });
        const done = message => ({
          ok: true,
          message,
          doneLabel: t('voiceFlow.mandi.seeMarkets'),
          onDone: openCrop,
        });

        try {
          const found = await findPrice(crop.id);

          if (!found) {
            return done(t('voiceFlow.mandi.noPrice', { name }));
          }

          return done(
            t(
              found.isToday === false
                ? 'voiceFlow.mandi.latestPrice'
                : 'voiceFlow.mandi.todayPrice',
              {
                name,
                place: found.place,
                quintal: Math.round(found.price),
                kg: Math.round(found.price / 10) / 10,
              },
            ),
          );
        } catch {
          // the price could not be read: the crop page can still try
          return done(t('voiceFlow.mandi.openPrices', { name }));
        }
      },
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language, navigation, store]);
}

/* WAREHOUSE: say a place or name -> pick -> open it */

export function useWarehouseVoiceFlow(navigation) {
  const language = useVoiceLanguage();
  const { location } = useLocation();

  const latitude = location?.latitude;
  const longitude = location?.longitude;

  return useMemo(
    () => ({
      id: 'warehouse',
      title: t('voiceFlow.warehouse.title'),
      noConfirm: true,

      steps: [
        queryStep(
          'query',
          'voiceFlow.warehouse.search',
          'voiceFlow.warehouse.askQuery',
        ),
        {
          key: 'warehouse',
          title: t('voiceFlow.warehouse.warehouse'),
          type: 'choice',
          readOptions: true,
          emptyGoTo: 'query',
          emptyPrompt: () => t('voiceFlow.warehouse.noWarehouses'),
          options: async answers => {
            const coords =
              typeof latitude === 'number' && typeof longitude === 'number'
                ? { latitude, longitude }
                : null;

            const found = sortWarehouses(
              filterWarehouses(withDistances(coords), {
                query: answers.query,
              }),
              coords ? 'nearest' : 'name',
            ).slice(0, 5);

            return found.map(item => ({
              value: item,
              label: item.name,
              spoken: item.name,
            }));
          },
          prompt: () => t('voiceFlow.warehouse.askWarehouse'),
          label: item => item.name,
        },
      ],

      summary: () => '',

      submit: async answers => ({
        ok: true,
        message: t('voiceFlow.warehouse.opening', {
          name: answers.warehouse.name,
        }),
        doneLabel: t('voiceFlow.open'),
        onDone: () =>
          navigation.navigate(WAREHOUSE_ROUTES.DETAILS, {
            warehouseId: answers.warehouse.id,
          }),
      }),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [language, navigation, latitude, longitude],
  );
}
