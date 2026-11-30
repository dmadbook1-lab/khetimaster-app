/*
|--------------------------------------------------------------------------
| LIVESTOCK RULES
|--------------------------------------------------------------------------
|
| Keep in sync with the LIVESTOCK entries of the backend's
| marketCategories.js. Pure data, no React Native imports.
|
*/

export const LIVESTOCK_UNIT = 'animal';

export const LIVESTOCK_CATEGORIES = [
  'cow',
  'buffalo',
  'bullock',
  'calf',
  'goat',
  'sheep',
  'poultry',
  'camel',
  'horse',
  'other_livestock',
];

const MILKING = ['cow', 'buffalo', 'goat', 'camel', 'other_livestock'];

const FIXED_GENDER = { cow: 'female', bullock: 'male' };

// common breeds, offered as quick answers (stored in English)
export const BREEDS = {
  cow: ['Gir', 'Sahiwal', 'HF Cross', 'Jersey', 'Deoni'],
  buffalo: ['Murrah', 'Mehsana', 'Jaffarabadi', 'Pandharpuri'],
  bullock: ['Khillar', 'Red Kandhari', 'Hallikar', 'Ongole'],
  calf: ['Gir', 'HF Cross', 'Jersey', 'Murrah'],
  goat: ['Osmanabadi', 'Sirohi', 'Jamunapari', 'Boer'],
  sheep: ['Deccani', 'Madgyal', 'Marwari', 'Nellore'],
  poultry: ['Desi', 'Kadaknath', 'Broiler', 'Layer'],
  camel: ['Bikaneri', 'Jaisalmeri', 'Kutchi'],
  horse: ['Marwari', 'Kathiawari'],
  other_livestock: [],
};

export const fixedGender = category => FIXED_GENDER[category] || null;

export const genderOptions = (category, quantity) => {
  if (fixedGender(category)) return [fixedGender(category)];
  return Number(quantity) > 1 ? ['female', 'male', 'mixed'] : ['female', 'male'];
};

export const hasMilk = (category, gender) =>
  MILKING.includes(category) && gender !== 'male';

export const canBePregnant = (category, gender) =>
  gender !== 'male' && !!category && !['poultry', 'bullock'].includes(category);
