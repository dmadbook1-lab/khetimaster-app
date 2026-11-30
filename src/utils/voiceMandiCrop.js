import { findCropInSpeech } from './voiceIntentMatcher';
import { closestOption, matchOption } from './voiceParsers';

// words about the market itself. "बाजार" sounds like "बाजरा" (bajra), so
// these are dropped before any name or spelling match
const MARKET_WORDS = new Set([
  'बाजार', 'बाज़ार', 'बाजारभाव', 'बाजारातील', 'बाजारात', 'मंडी', 'भाव', 'दर',
  'रेट', 'bazar', 'bazaar', 'market', 'mandi', 'bhav', 'bhaav', 'rate',
  'rates', 'price', 'prices',
]);

const withoutMarketWords = text =>
  String(text || '')
    .split(/\s+/)
    .filter(word => !MARKET_WORDS.has(word.toLowerCase()))
    .join(' ')
    .trim();

/*
 * What was said -> one of the mandi crops, or null. Understands whole
 * sentences ("कांद्याचा भाव काय आहे", "tamatar ka rate batao").
 *
 * crops: [{id, name, commodity, aliases?}]. translate gives the crop name
 * in the app language.
 */
export const findMandiCrop = (text, crops = [], translate = name => name) => {
  const options = crops.map(crop => ({
    value: crop,
    label: translate(crop.name),
    aliases: [crop.name, crop.commodity, ...(crop.aliases || [])].filter(
      Boolean,
    ),
  }));

  // an exact name wins over the looser keyword lists
  const spoken = String(text || '').trim().toLowerCase();
  const exact = options.find(option =>
    [option.label, ...option.aliases].some(
      name => String(name).toLowerCase() === spoken,
    ),
  );
  if (exact) return exact.value;

  const cropId = findCropInSpeech(text);
  const known = cropId && crops.find(crop => crop.id === cropId);
  if (known) return known;

  const rest = withoutMarketWords(text);
  if (!rest) return null;

  return (
    matchOption(rest, options)?.value ||
    // spelling slips only: a loose guess would open the wrong crop
    closestOption(rest, options, 0.75)?.option?.value ||
    null
  );
};
