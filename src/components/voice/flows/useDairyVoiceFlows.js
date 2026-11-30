import { useMemo } from 'react';
import { useSelector, useStore } from 'react-redux';

import { useLocation } from '../../../context/LocationContext';
import { createDairyProductApi, getDairyProductsApi } from '../../../api/dairyApi';
import { addToDairyCart, registerDairySeller } from '../../../redux/slices/dairySlice';
import { DAIRY_ROUTES } from '../../../constants/dairyRoutes';
import {
  DAIRY_CATEGORY_KEYS,
  MILK_TYPES,
  SELLER_TYPES,
  isStep,
  lowestOrder,
  unitsFor,
} from '../../../utils/dairyData';
import {
  buildProductPayload,
  dairyErrorText,
  formatDairyQuantity,
  toDairyFailure,
  unitLabel,
  validateProductForm,
  validateSellerForm,
} from '../../../utils/dairyFormat';
import {
  isFree,
  parseDairyQuantity,
  parseRupees,
} from '../../../utils/voiceLivestock';
import { findDairyInSpeech } from '../../../utils/voiceIntentMatcher';
import { matchOption } from '../../../utils/voiceParsers';
import { DAIRY_WORDS } from '../../../utils/voiceCommandData';
import { formatRupees } from '../../../utils/marketFormat';
import { buildSellerPayload, initialSellerForm } from '../../dairy/sellerForm';
import i18n from '../../../translation/i18n';
import { getVoiceLanguage, t, useVoiceLanguage } from './flowHelpers';

/*
 * Hands-free dairy:
 *   buy      : product kind -> product -> quantity -> add to cart
 *   add      : kind -> milk -> price -> quantity -> publish
 *   register : dairy name -> seller type -> milk -> delivery -> register
 * Ordering and photos need the screen, so the flows end there.
 */

const inVoice = (key, vars) => i18n.t(key, { ...vars, lng: getVoiceLanguage() });
const categoryName = key => inVoice(`dairy.categories.${key}`);
const milkName = key => inVoice(`dairy.milkTypes.${key}`);

const categoryStep = (prompt, keys = DAIRY_CATEGORY_KEYS) => ({
  key: 'category',
  title: t('voiceFlow.dairy.product'),
  type: 'choice',
  options: async () =>
    keys.map(key => ({
      value: key,
      label: categoryName(key),
      aliases: [key, ...(DAIRY_WORDS[key] || [])],
    })),
  prompt: () => t(prompt),
  label: categoryName,
});

const MILK_ALIASES = {
  cow: ['cow', 'gaay', 'गाय', 'गाई', 'गायीचे'],
  buffalo: ['buffalo', 'bhains', 'भैंस', 'म्हैस', 'म्हशीचे'],
  goat: ['goat', 'bakri', 'बकरी', 'शेळी', 'शेळीचे'],
  mixed: ['mixed', 'both', 'मिक्स', 'मिश्र', 'मिला जुला', 'दोनों', 'दोन्ही'],
};

const milkStep = (prompt, extra = {}) => ({
  key: 'milkType',
  title: t('voiceFlow.dairy.milk'),
  type: 'choice',
  options: async () =>
    MILK_TYPES.map(key => ({
      value: key,
      label: milkName(key),
      aliases: MILK_ALIASES[key],
    })),
  prompt: () => t(prompt),
  label: milkName,
  ...extra,
});

export function useDairyBuyVoiceFlow(navigation) {
  const language = useVoiceLanguage();
  const store = useStore();
  const { location } = useLocation();
  const district = location?.district || '';

  return useMemo(
    () => ({
      id: 'dairy-buy',
      title: t('voiceFlow.dairy.buyTitle'),
      confirm: {
        yes: t('voiceFlow.dairy.addYes'),
        no: t('voiceFlow.no_change'),
        question: t('voiceFlow.dairy.addQuestion'),
        busy: t('voiceFlow.dairy.adding'),
      },

      steps: [
        {
          ...categoryStep('voiceFlow.dairy.askWhat'),
          // "मुझे दूध चाहिए" as well as just "दूध"
          type: 'custom',
          parse: (text, { options }) =>
            findDairyInSpeech(text)?.category ||
            // names the matcher leaves out, e.g. "चीज़"
            matchOption(text, options)?.value ||
            null,
        },
        {
          key: 'product',
          title: t('voiceFlow.dairy.which'),
          type: 'choice',
          readOptions: true,
          emptyGoTo: 'category',
          emptyPrompt: () => t('voiceFlow.dairy.noProducts'),
          options: async answers => {
            const base = { category: answers.category, inStock: 'true', limit: 5 };
            let response = district
              ? await getDairyProductsApi({ ...base, district })
              : null;

            // nothing in the district: look everywhere
            if (!response?.products?.length) {
              response = await getDairyProductsApi(base);
            }

            return (response?.products || []).map(product => ({
              value: product,
              label: `${product.name} · ${product.seller.businessName}`,
              aliases: [product.name, product.seller.businessName],
              spoken: t('voiceFlow.dairy.option', {
                name: product.name,
                shop: product.seller.businessName,
                amount: product.price,
                unit: unitLabel(product.unit, product.packSize),
              }),
            }));
          },
          prompt: () => t('voiceFlow.dairy.askWhich'),
          label: product => product.name,
        },
        {
          key: 'quantity',
          title: t('voiceFlow.dairy.quantity'),
          type: 'custom',
          parse: (text, { answers }) => {
            const { product } = answers;
            const quantity = parseDairyQuantity(text, product.unit);

            return quantity !== null &&
              quantity >= lowestOrder(product) &&
              quantity <= product.stock &&
              isStep(quantity, product.unit)
              ? quantity
              : null;
          },
          // saying the limits helps the buyer answer the first time
          prompt: ({ product }) =>
            t('voiceFlow.dairy.askQuantity', {
              min: formatDairyQuantity(lowestOrder(product), product.unit),
              stock: formatDairyQuantity(product.stock, product.unit),
            }),
          label: value => String(value),
        },
      ],

      summary: ({ product, quantity }) =>
        t('voiceFlow.dairy.buySummary', {
          quantity: formatDairyQuantity(quantity, product.unit, product.packSize),
          name: product.name,
          shop: product.seller.businessName,
          amount: Math.round(product.price * quantity * 100) / 100,
        }),

      submit: async ({ product, quantity }) => {
        try {
          await store
            .dispatch(addToDairyCart({ productId: product._id, quantity }))
            .unwrap();

          return {
            ok: true,
            message: t('voiceFlow.dairy.addedToCart', { name: product.name }),
            doneLabel: t('voiceFlow.openCart'),
            onDone: () => navigation.navigate(DAIRY_ROUTES.CART),
          };
        } catch (failure) {
          return { ok: false, message: dairyErrorText(failure) };
        }
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [language, navigation, store, district],
  );
}

export function useDairyProductVoiceFlow(navigation, onAdded) {
  const language = useVoiceLanguage();

  return useMemo(() => {
    // voice sells loose milk and ghee; packets need the form
    const unitOf = answers => unitsFor(answers.category)[0];

    const toForm = answers => {
      const milkType = answers.milkType || null;

      return {
        category: answers.category,
        unit: unitOf(answers),
        milkType,
        // buyers see the name in the seller's own language
        name: [milkType && milkName(milkType), categoryName(answers.category)]
          .filter(Boolean)
          .join(' '),
        packSize: '',
        description: '',
        price: String(answers.price),
        stock: String(answers.stock),
        minOrder: '',
        shelfLifeDays: '',
        images: [],
      };
    };

    return {
      id: 'dairy-add',
      title: t('voiceFlow.dairy.addTitle'),
      confirm: {
        yes: t('voiceFlow.sellAnimal.confirmYes'),
        no: t('voiceFlow.no_change'),
        question: t('voiceFlow.sellAnimal.confirmQuestion'),
        busy: t('voiceFlow.sellAnimal.publishing'),
      },

      steps: [
        // "other" needs a typed name
        categoryStep(
          'voiceFlow.dairy.askSellWhat',
          DAIRY_CATEGORY_KEYS.filter(key => key !== 'other'),
        ),
        milkStep('voiceFlow.dairy.askMilk'),
        {
          key: 'price',
          title: t('voiceFlow.sellAnimal.price'),
          type: 'custom',
          parse: text => {
            const price = parseRupees(text);
            return price !== null && price <= 100000 ? price : null;
          },
          prompt: answers =>
            t('voiceFlow.dairy.askPrice', { unit: unitLabel(unitOf(answers)) }),
          label: value => formatRupees(value),
        },
        {
          key: 'stock',
          title: t('voiceFlow.dairy.quantity'),
          type: 'custom',
          parse: (text, { answers }) => {
            const quantity = parseDairyQuantity(text, unitOf(answers));
            return quantity > 0 &&
              quantity <= 100000 &&
              isStep(quantity, unitOf(answers))
              ? quantity
              : null;
          },
          prompt: answers =>
            t('voiceFlow.dairy.askStock', { unit: unitLabel(unitOf(answers)) }),
          label: value => String(value),
        },
      ],

      summary: answers => {
        const form = toForm(answers);

        return t('voiceFlow.dairy.sellSummary', {
          name: form.name,
          quantity: formatDairyQuantity(answers.stock, form.unit),
          amount: answers.price,
          unit: unitLabel(form.unit),
        });
      },

      submit: async answers => {
        const form = toForm(answers);
        const problem = validateProductForm(form);

        if (problem) return { ok: false, message: problem };

        try {
          const { product } = await createDairyProductApi(buildProductPayload(form));
          onAdded?.();

          return {
            ok: true,
            message: t('voiceFlow.dairy.productAdded', { name: product.name }),
            doneLabel: t('voiceFlow.sellAnimal.addPhotos'),
            onDone: () =>
              navigation.navigate(DAIRY_ROUTES.PRODUCT_FORM, { product }),
          };
        } catch (error) {
          return { ok: false, message: dairyErrorText(toDairyFailure(error)) };
        }
      },
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language, navigation, onAdded]);
}

const SELLER_ALIASES = {
  farmer: ['farmer', 'kisan', 'किसान', 'शेतकरी'],
  dairy_farm: ['dairy farm', 'डेयरी फार्म', 'डेअरी फार्म', 'गोठा', 'तबेला'],
  cooperative: ['cooperative', 'society', 'सहकारी', 'सोसायटी', 'संघ'],
  shop: ['shop', 'दुकान', 'दुकानदार'],
};

export function useDairyRegisterVoiceFlow(navigation) {
  const language = useVoiceLanguage();
  const store = useStore();
  const user = useSelector(state => state.auth.user);
  const { location } = useLocation();
  const state = location?.state || user?.state || '';
  const district = location?.district || user?.district || '';

  return useMemo(() => {
    // phone and address come from the profile and the phone's location
    const toForm = answers => {
      const form = initialSellerForm(null, user);

      return {
        ...form,
        businessName: answers.businessName,
        sellerType: answers.sellerType,
        milkSources:
          answers.milkType === 'mixed' ? ['cow', 'buffalo'] : [answers.milkType],
        location: { ...form.location, state, district },
        deliveryAvailable: Boolean(answers.delivery),
        deliveryFee: answers.delivery ? String(answers.deliveryFee) : '',
      };
    };

    return {
      id: 'dairy-register',
      title: t('voiceFlow.dairy.registerTitle'),
      confirm: {
        yes: t('voiceFlow.dairy.registerYes'),
        no: t('voiceFlow.no_change'),
        question: t('voiceFlow.dairy.registerQuestion'),
        busy: t('voiceFlow.dairy.registering'),
      },

      steps: [
        {
          key: 'businessName',
          title: t('voiceFlow.dairy.name'),
          type: 'text',
          prompt: () => t('voiceFlow.dairy.askName'),
          label: value => value,
        },
        {
          key: 'sellerType',
          title: t('voiceFlow.dairy.sellerType'),
          type: 'choice',
          readOptions: true,
          options: async () =>
            SELLER_TYPES.map(key => ({
              value: key,
              label: t(`dairy.sellerTypes.${key}`),
              aliases: SELLER_ALIASES[key],
            })),
          prompt: () => t('voiceFlow.dairy.askSellerType'),
        },
        milkStep('voiceFlow.dairy.askSources'),
        {
          key: 'delivery',
          title: t('voiceFlow.dairy.delivery'),
          type: 'yesno',
          prompt: () => t('voiceFlow.dairy.askDelivery'),
        },
        {
          key: 'deliveryFee',
          title: t('voiceFlow.dairy.fee'),
          type: 'custom',
          when: answers => answers.delivery === true,
          parse: text => (isFree(text) ? 0 : parseRupees(text)),
          prompt: () => t('voiceFlow.dairy.askFee'),
          label: value => formatRupees(value),
        },
      ],

      summary: answers => {
        const form = toForm(answers);
        const delivery = !form.deliveryAvailable
          ? t('voiceFlow.dairy.pickupOnly')
          : answers.deliveryFee
          ? t('voiceFlow.dairy.deliveryAt', { amount: answers.deliveryFee })
          : t('voiceFlow.dairy.deliveryFree');

        return t('voiceFlow.dairy.registerSummary', {
          name: form.businessName,
          delivery,
          phone: form.phoneNumber,
          district: form.location.district,
        });
      },

      submit: async answers => {
        const form = toForm(answers);
        const problem = validateSellerForm(form);

        if (problem) {
          return {
            ok: false,
            message: `${problem} ${t('voiceFlow.dairy.useForm')}`,
          };
        }

        try {
          await store.dispatch(registerDairySeller(buildSellerPayload(form))).unwrap();

          return {
            ok: true,
            message: t('voiceFlow.dairy.registered', { name: form.businessName }),
            doneLabel: t('voiceFlow.dairy.addFirst'),
            onDone: () => navigation.navigate(DAIRY_ROUTES.PRODUCT_FORM),
          };
        } catch (failure) {
          return { ok: false, message: dairyErrorText(failure) };
        }
      },
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language, navigation, store, user, state, district]);
}
