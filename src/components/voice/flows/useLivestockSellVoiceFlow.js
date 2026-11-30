import { useMemo } from 'react';
import { useSelector, useStore } from 'react-redux';

import { useLocation } from '../../../context/LocationContext';
import { createMarketListing } from '../../../redux/slices/marketSlice';
import { MARKET_ROUTES } from '../../../constants/marketRoutes';
import {
  BREEDS,
  LIVESTOCK_CATEGORIES,
  LIVESTOCK_UNIT,
  canBePregnant,
  fixedGender,
  genderOptions,
  hasMilk,
} from '../../../utils/livestockData';
import {
  ageLabel,
  breedLabel,
  buildListingPayload,
  formatRupees,
  validateListingForm,
} from '../../../utils/marketFormat';
import {
  isDontKnow,
  parseAgeMonths,
  parseRupees,
  parseSpokenAmount,
} from '../../../utils/voiceLivestock';
import { matchOption, parseNumber } from '../../../utils/voiceParsers';
import { LIVESTOCK_WORDS } from '../../../utils/voiceCommandData';
import { optKey } from '../../../utils/tOpt';
import i18n from '../../../translation/i18n';
import { apiMessage, getVoiceLanguage, t, useVoiceLanguage } from './flowHelpers';

/*
 * Hands-free "sell my animal":
 *   animal -> how many -> breed -> age -> gender -> milk -> pregnant ->
 *   vaccinated -> price -> confirm -> publish
 * Questions that do not apply (milk for a bullock) are skipped. Photos
 * cannot be added by voice, so the done button opens the listing to add
 * them.
 */

// words said for each gender, in the three voice languages
const GENDER_ALIASES = {
  female: ['female', 'maada', 'madi', 'मादा', 'मादी', 'फीमेल'],
  male: ['male', 'nar', 'नर', 'मेल'],
  mixed: ['mixed', 'both', 'dono', 'दोनों', 'मिले जुले', 'मिक्स', 'दोन्ही', 'मिश्र'],
};

// the English name of a breed is what gets stored
const breedOption = breed => ({
  value: breed,
  label: breedLabel(breed),
  aliases: [
    breed,
    i18n.t(`livestock.breeds.${optKey(breed)}`, { lng: 'hi' }),
    i18n.t(`livestock.breeds.${optKey(breed)}`, { lng: 'mr' }),
  ],
});

const inVoice = (key, vars) => i18n.t(key, { ...vars, lng: getVoiceLanguage() });

const animalName = category => inVoice(`livestock.animal.${category}`);

export default function useLivestockSellVoiceFlow(navigation) {
  const language = useVoiceLanguage();
  const store = useStore();
  const { location } = useLocation();
  const user = useSelector(state => state.auth.user);

  const state = location?.state || user?.state || '';
  const district = location?.district || user?.district || '';

  return useMemo(() => {
    const toForm = answers => {
      const count = Number(answers.count) || 1;
      const gender = fixedGender(answers.category) || answers.gender;
      const breed = answers.breed || '';

      return {
        kind: 'LIVESTOCK',
        category: answers.category,
        // buyers see the title in the seller's own language
        title: [breedLabel(breed), animalName(answers.category)]
          .filter(Boolean)
          .join(' '),
        description: '',
        images: [],
        unit: LIVESTOCK_UNIT,
        quantity: String(count),
        minOrderQuantity: '',
        pricePerUnit: String(answers.price),
        isNegotiable: true,
        breed,
        gender,
        ageYears: '',
        ageExtraMonths: String(answers.age),
        weightKg: '',
        milkYieldPerDay:
          answers.milk === undefined || answers.milk === ''
            ? ''
            : String(answers.milk),
        lactationNumber: '',
        isPregnant: Boolean(answers.pregnant),
        pregnancyMonths: '',
        isVaccinated: Boolean(answers.vaccinated),
        healthNotes: '',
        earTagNumber: '',
        deliveryAvailable: false,
        deliveryNotes: '',
        // blank fields are filled from the seller's profile by the server
        location: { state, district, taluka: '', village: '', pincode: '' },
      };
    };

    return {
      id: 'sell-livestock',
      title: t('voiceFlow.sellAnimal.title'),
      confirm: {
        yes: t('voiceFlow.sellAnimal.confirmYes'),
        no: t('voiceFlow.no_change'),
        question: t('voiceFlow.sellAnimal.confirmQuestion'),
        busy: t('voiceFlow.sellAnimal.publishing'),
      },

      steps: [
        {
          key: 'category',
          title: t('voiceFlow.sellAnimal.animal'),
          type: 'choice',
          options: async () =>
            LIVESTOCK_CATEGORIES.map(category => ({
              value: category,
              label: t(`livestock.categories.${category}`),
              aliases: [
                animalName(category),
                ...(LIVESTOCK_WORDS[category] || []),
              ],
            })),
          prompt: () => t('voiceFlow.sellAnimal.askAnimal'),
          label: value => animalName(value),
        },
        {
          key: 'count',
          title: t('voiceFlow.sellAnimal.count'),
          type: 'number',
          min: 1,
          max: 500,
          optional: true,
          defaultValue: 1,
          prompt: () => t('voiceFlow.sellAnimal.askCount'),
          label: value => String(value),
        },
        {
          key: 'breed',
          title: t('voiceFlow.sellAnimal.breed'),
          type: 'custom',
          optional: true,
          defaultValue: '',
          options: async answers => [
            ...(BREEDS[answers.category] || []).map(breedOption),
            { value: '', label: t('voiceFlow.sellAnimal.notSure') },
          ],
          parse: (text, { options }) => {
            if (isDontKnow(text)) return '';
            const known = matchOption(
              text,
              options.filter(option => option.value),
            );
            if (known) return known.value;
            // an unlisted breed is stored as it was said
            const said = String(text).trim();
            return said.length > 1 && said.length <= 100 ? said : null;
          },
          prompt: () => t('voiceFlow.sellAnimal.askBreed'),
          label: value => breedLabel(value),
        },
        {
          key: 'age',
          title: t('voiceFlow.sellAnimal.age'),
          type: 'custom',
          parse: text => parseAgeMonths(text),
          prompt: () => t('voiceFlow.sellAnimal.askAge'),
          label: value => ageLabel(value),
        },
        {
          key: 'gender',
          title: t('voiceFlow.sellAnimal.gender'),
          type: 'choice',
          when: answers => !fixedGender(answers.category),
          options: async answers =>
            genderOptions(answers.category, answers.count).map(gender => ({
              value: gender,
              label: t(`livestock.genders.${gender}`),
              aliases: GENDER_ALIASES[gender],
            })),
          prompt: () => t('voiceFlow.sellAnimal.askGender'),
          label: value => t(`livestock.genders.${value}`),
        },
        {
          key: 'milk',
          title: t('voiceFlow.sellAnimal.milk'),
          type: 'custom',
          optional: true,
          defaultValue: '',
          when: answers =>
            hasMilk(
              answers.category,
              fixedGender(answers.category) || answers.gender,
            ),
          parse: text => {
            // parseNumber also knows "zero"
            const litres = parseSpokenAmount(text) ?? parseNumber(text);
            return litres !== null && litres >= 0 && litres <= 80
              ? litres
              : null;
          },
          prompt: () => t('voiceFlow.sellAnimal.askMilk'),
          label: litres => t('livestock.milkPerDay', { litres }),
        },
        {
          key: 'pregnant',
          title: t('voiceFlow.sellAnimal.pregnant'),
          type: 'yesno',
          // asked only for a single female; a group is described in the listing
          when: answers => {
            const gender = fixedGender(answers.category) || answers.gender;
            return (
              gender === 'female' &&
              Number(answers.count) <= 1 &&
              canBePregnant(answers.category, gender)
            );
          },
          prompt: () => t('voiceFlow.sellAnimal.askPregnant'),
        },
        {
          key: 'vaccinated',
          title: t('voiceFlow.sellAnimal.vaccinated'),
          type: 'yesno',
          prompt: () => t('voiceFlow.sellAnimal.askVaccinated'),
        },
        {
          key: 'price',
          title: t('voiceFlow.sellAnimal.price'),
          type: 'custom',
          parse: text => parseRupees(text),
          prompt: answers =>
            Number(answers.count) > 1
              ? t('voiceFlow.sellAnimal.askPriceEach')
              : t('voiceFlow.sellAnimal.askPrice'),
          label: value => formatRupees(value),
        },
      ],

      summary: answers => {
        const form = toForm(answers);
        const details = [
          ageLabel(answers.age),
          t(`livestock.genders.${form.gender}`),
          form.milkYieldPerDay !== '' &&
            t('livestock.milkPerDay', { litres: form.milkYieldPerDay }),
          form.isPregnant && t('livestock.fields.pregnant'),
          t(
            form.isVaccinated
              ? 'voiceFlow.sellAnimal.vaccinatedYes'
              : 'voiceFlow.sellAnimal.vaccinatedNo',
          ),
        ]
          .filter(Boolean)
          .join(', ');

        return t(
          Number(form.quantity) > 1
            ? 'voiceFlow.sellAnimal.summaryMany'
            : 'voiceFlow.sellAnimal.summaryOne',
          {
            number: form.quantity,
            name: form.title,
            details,
            // plain digits are read aloud correctly
            amount: answers.price,
          },
        );
      },

      submit: async answers => {
        const form = toForm(answers);
        const error = validateListingForm(form, { isCreate: true });

        if (error) return { ok: false, message: error };

        try {
          const result = await store
            .dispatch(
              createMarketListing(
                buildListingPayload(form, { isCreate: true }),
              ),
            )
            .unwrap();

          const { listing } = result;

          return {
            ok: true,
            message: t('voiceFlow.sellAnimal.success', { name: form.title }),
            doneLabel: t('voiceFlow.sellAnimal.addPhotos'),
            onDone: () => navigation.replace(MARKET_ROUTES.SELL, { listing }),
            // leave the filled form so the animal is not listed twice
            onDismiss: () =>
              navigation.replace(MARKET_ROUTES.LISTING_DETAILS, {
                listingId: listing._id,
              }),
          };
        } catch (failure) {
          return {
            ok: false,
            message: apiMessage(
              typeof failure === 'string' ? { message: failure } : failure,
              t('voiceFlow.failed'),
            ),
          };
        }
      },
    };
    // rebuild when the app language changes so prompts are in that language
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language, state, district, navigation, store]);
}
