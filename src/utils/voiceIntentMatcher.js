import { looseWords, skeleton } from './voiceTransliterate';
import {
  ANIMAL_WORDS,
  BUY_WORDS,
  CANCEL_PHRASES,
  CANCEL_WHOLE_PHRASES,
  COMMANDS,
  CROP_WORDS,
  DAIRY_WORDS,
  GREETING_PHRASES,
  LIVESTOCK_WORDS,
  MY_WORDS,
  NOT_DAIRY_WORDS,
  NOT_THE_ANIMAL_WORDS,
  ORDER_WORDS,
  PRICE_WORDS,
  QUESTION_WORDS,
  SELL_WORDS,
  WANT_WORDS,
} from './voiceCommandData';

/*
|--------------------------------------------------------------------------
| VOICE INTENT MATCHER (pure: no i18n / React Native)
|--------------------------------------------------------------------------
|
| Everything is compared as loose Latin words (voiceTransliterate), so a
| Marathi "मला ट्रॅक्टर बुक करायचा आहे", a Tamil "டிராக்டர் வேண்டும்"
| and an English "book a tractor" all reach the tractor screen.
|
| Result:
|   { type: 'empty' | 'cancel' | 'greeting' | 'unknown' }
|   { type: 'crop-price', cropId }
|   { type: 'command', id, confident, params? }
|
| confident: false when a long sentence also has a question word
| ("गेहूं में रोग क्यों लगता है") - the caller may ask AI whether the
| farmer wants that screen or an answer.
|
*/

// a keyword of this many letters also matches with a suffix
const PREFIX_MIN = 5;
const SKELETON_MIN = 4;
const LONG_SENTENCE_WORDS = 5;

// words that start like a keyword but mean something else
const NOT_A_SUFFIX = new Set(['mandir', 'mandiro', 'mandirat', 'mandirmen']);

const compile = phrase => looseWords(phrase);

const compileList = list =>
  [...new Set(list)].map(compile).filter(words => words.length > 0);

const COMPILED = COMMANDS.map(command => ({
  command,
  phrases: compileList(command.phrases),
  skeletons: command.loanwords.map(skeleton).filter(s => s.length >= SKELETON_MIN),
}));

const CANCEL = compileList(CANCEL_PHRASES);
const CANCEL_WHOLE = new Set(compileList(CANCEL_WHOLE_PHRASES).map(w => w.join(' ')));
const GREETINGS = compileList(GREETING_PHRASES);
const ANIMALS = compileList(ANIMAL_WORDS);
const QUESTIONS = new Set(compileList(QUESTION_WORDS).map(w => w.join(' ')));
const PRICES = compileList(PRICE_WORDS);
const SELL = compileList(SELL_WORDS);
const BUY = compileList(BUY_WORDS);
const NOT_THE_ANIMAL = new Set(
  compileList(NOT_THE_ANIMAL_WORDS).map(w => w.join(' ')),
);

/*
 * Animal names are short and look like the start of other words, so they
 * match whole words only.
 */
const ANIMAL_KINDS = Object.entries(LIVESTOCK_WORDS).map(([category, names]) => ({
  category,
  names: new Set(compileList(names).map(w => w.join(' '))),
}));

/*
 * "गया" / "गई" (went) loosen to the same spelling as "गाय" / "गाई" (cow),
 * so they are dropped before looking for an animal.
 */
const WENT = /(^|\s)(गया|गयी|गई|गए|गये|gaya|gayi|gaye)(?=$|[\s।,.?!])/gi;

const wordsForAnimal = text => looseWords(String(text).replace(WENT, '$1'));

const animalIn = words => {
  if (words.some(w => NOT_THE_ANIMAL.has(w))) return null;

  const found = ANIMAL_KINDS.filter(({ names }) =>
    words.some(w => names.has(w)),
  ).map(item => item.category);

  if (!found.length) return null;

  const specific = found.filter(category => category !== 'any');
  // two different animals: show all of them. A calf wins over its parent.
  const category = specific.includes('calf')
    ? 'calf'
    : specific.length === 1
    ? specific[0]
    : null;

  return { category };
};

/*
 * The animal being talked about, e.g. in the market voice search:
 * "मुर्रा भैंस" -> { category: 'buffalo' }, "cattle" -> { category: null },
 * "cow milk" -> null
 */
export const findLivestockInSpeech = text => animalIn(wordsForAnimal(text));

const WANT = compileList(WANT_WORDS);
const MINE = compileList(MY_WORDS);
const ORDERS = compileList(ORDER_WORDS);
const NOT_DAIRY = new Set(compileList(NOT_DAIRY_WORDS).map(w => w.join(' ')));
const DAIRY_KINDS = Object.entries(DAIRY_WORDS).map(([category, names]) => ({
  category,
  names: new Set(compileList(names).map(w => w.join(' '))),
}));

// "तक" (until) loosens to the same spelling as "ताक" (buttermilk)
const UNTIL = /(^|\s)(तक|tak)(?=$|[\s।,.?!])/gi;

const dairyIn = words => {
  if (words.some(w => NOT_DAIRY.has(w))) return null;

  const found = DAIRY_KINDS.filter(({ names }) =>
    words.some(w => names.has(w)),
  ).map(item => item.category);

  if (!found.length) return null;

  const specific = found.filter(category => category !== 'any');

  // "दूध डेअरी" is milk; two products show the whole shop
  return { category: specific.length === 1 ? specific[0] : null };
};

const wordsForDairy = text => looseWords(String(text).replace(UNTIL, '$1'));

/*
 * The dairy product being talked about, e.g. in the dairy voice search.
 */
export const findDairyInSpeech = text => dairyIn(wordsForDairy(text));

const CROPS = Object.entries(CROP_WORDS).map(([cropId, names]) => ({
  cropId,
  names: compileList(names),
}));

const wordMatches = (keyword, spoken) =>
  keyword === spoken ||
  (keyword.length >= PREFIX_MIN &&
    spoken.startsWith(keyword) &&
    !NOT_A_SUFFIX.has(spoken));

// phrase words appear one after another in what was said
const phraseAt = (words, phrase) => {
  for (let start = 0; start + phrase.length <= words.length; start += 1) {
    if (phrase.every((word, k) => wordMatches(word, words[start + k]))) {
      return true;
    }
  }
  return false;
};

const anyPhrase = (words, phrases) => phrases.some(p => phraseAt(words, p));

// crop names change at the end in Marathi/Hindi ("कांदा" -> "कांद्याचा").
// Exact only where the stem is another word: बाजरा ~ बाजार (market).
const EXACT_CROPS = new Set(['bajra']);

const cropWordMatches = (name, spoken, cropId) => {
  if (name === spoken) return true;
  if (EXACT_CROPS.has(cropId)) return false;
  const stem = name.length > 4 ? name.replace(/[aeiou]$/, '') : name;
  return stem.length >= 4 && spoken.startsWith(stem);
};

const cropIdIn = words => {
  for (const { cropId, names } of CROPS) {
    const found = names.some(name =>
      name.length === 1
        ? words.some(w => cropWordMatches(name[0], w, cropId))
        : phraseAt(words, name),
    );
    if (found) return cropId;
  }

  return null;
};

// on its own a crop name only means "price" when a price word is also said
const findCrop = words =>
  anyPhrase(words, PRICES) ? cropIdIn(words) : null;

// the crop named anywhere in a sentence, e.g. on the mandi voice search
export const findCropInSpeech = text => cropIdIn(looseWords(text));

const isQuestion = words =>
  words.length >= LONG_SENTENCE_WORDS && words.some(w => QUESTIONS.has(w));

const animalTrade = (transcript, words, ranked) => {
  // a sick animal still goes to the vet
  if (ranked.some(r => r.command.id === 'doctor')) return null;

  const animal = animalIn(wordsForAnimal(transcript));
  if (!animal) return null;

  // sell first: Marathi "विकतो" (selling) also starts like "विकत" (buy)
  const id = anyPhrase(words, SELL)
    ? 'livestock-sell'
    : anyPhrase(words, BUY)
    ? 'livestock-buy'
    : null;

  if (!id) return null;

  return {
    type: 'command',
    id,
    confident: !isQuestion(words),
    ...(animal.category && { params: { category: animal.category } }),
  };
};

const dairyTrade = (transcript, words, ranked) => {
  if (ranked.some(r => r.command.id === 'doctor')) return null;

  const dairy = dairyIn(wordsForDairy(transcript));
  if (!dairy) return null;

  const category = dairy.category && { params: { category: dairy.category } };
  const result = (id, extra) => ({
    type: 'command',
    id,
    confident: !isQuestion(words),
    ...extra,
  });

  // "मेरे दूध के ऑर्डर"; without "my" it is a wish to order
  if (anyPhrase(words, ORDERS) && anyPhrase(words, MINE)) {
    return result('dairy-orders');
  }

  if (anyPhrase(words, SELL)) return result('dairy-sell');

  const wanted =
    anyPhrase(words, BUY) ||
    anyPhrase(words, WANT) ||
    anyPhrase(words, PRICES) ||
    // just the product's name: "paneer", "देसी घी"
    words.length <= 2;

  // a longer sentence without these is probably a question for AI Guru
  if (!wanted) return null;

  // "my dairy" and "dairy seller" are the seller's own screens
  if (!dairy.category && ranked[0]?.command.id === 'dairy-sell') return null;

  return result('dairy', category);
};

const scoreCommands = words => {
  const wordSkeletons = words.map(skeleton);

  return COMPILED.map(({ command, phrases, skeletons }) => {
    let score = 0;

    for (const phrase of phrases) {
      if (phraseAt(words, phrase)) {
        score = Math.max(score, phrase.join(' ').length);
      }
    }

    for (const target of skeletons) {
      if (wordSkeletons.some(s => s.startsWith(target))) {
        score = Math.max(score, target.length + 3);
      }
    }

    return { command, score };
  })
    .filter(result => result.score > 0)
    .sort((a, b) => b.score - a.score);
};

export function matchVoiceIntent(transcript = '') {
  const words = looseWords(transcript);

  if (words.length === 0) return { type: 'empty' };

  if (CANCEL_WHOLE.has(words.join(' ')) || anyPhrase(words, CANCEL)) {
    return { type: 'cancel' };
  }

  const cropId = findCrop(words);
  if (cropId) return { type: 'crop-price', cropId };

  let ranked = scoreCommands(words);

  const trade =
    animalTrade(transcript, words, ranked) ||
    dairyTrade(transcript, words, ranked);
  if (trade) return trade;

  // "डेयरी लोन", "दूध निकालने की मशीन": not the dairy shop, so let AI answer
  if (words.some(w => NOT_DAIRY.has(w))) {
    ranked = ranked.filter(r => !r.command.id.startsWith('dairy'));
  }

  if (ranked.length === 0) {
    return anyPhrase(words, GREETINGS) ? { type: 'greeting' } : { type: 'unknown' };
  }

  // a sick cow is the vet's job, not crop monitoring
  if (
    anyPhrase(words, ANIMALS) &&
    ranked.some(r => ['doctor', 'crop-monitoring'].includes(r.command.id))
  ) {
    const vet = COMPILED.find(c => c.command.id === 'doctor');
    ranked = [
      { command: vet.command, score: Infinity },
      ...ranked.filter(r => !['doctor', 'crop-monitoring'].includes(r.command.id)),
    ];
  }

  const confident = !isQuestion(words);

  return { type: 'command', id: ranked[0].command.id, confident };
}

export const commandById = id => COMMANDS.find(command => command.id === id);

export { COMMANDS };
