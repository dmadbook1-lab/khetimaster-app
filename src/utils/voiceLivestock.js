/*
|--------------------------------------------------------------------------
| SPOKEN PRICES AND AGES (English, Hindi, Marathi)
|--------------------------------------------------------------------------
|
| An animal's price is said as "पचास हजार", "दीड लाख" or "1 lakh 20
| thousand". parseNumber in voiceParsers reads only the first number, so
| "50 हजार" would become 50. These parsers read the whole amount, and
| return null when a part was not understood, so the assistant asks again
| instead of listing the animal at a wrong price.
|
| Pure functions, no React Native or i18n.
|
*/

const DEVANAGARI_DIGITS = '०१२३४५६७८९';

// one spelling for nukta / chandrabindu variants of the same word
const fold = text =>
  String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[़‌‍]/g, '')
    .replace(/ँ/g, 'ं');

const tokenize = text =>
  fold(text)
    .replace(/[०-९]/g, ch => String(DEVANAGARI_DIGITS.indexOf(ch)))
    .replace(/(\d),(?=\d)/g, '$1')
    .match(/\d+(?:\.\d+)?|[a-zऀ-ॣ॰-ॿ]+/g) || [];

const table = entries =>
  Object.fromEntries(
    entries.flatMap(([value, list]) =>
      list.split(' ').map(word => [fold(word), value]),
    ),
  );

const NUMBERS = table([
  [0.5, 'half aadha adha आधा अर्धा अर्ध'],
  [0.25, 'quarter paav पाव'],
  [0, 'zero शून्य झिरो ज़ीरो जीरो'],
  [1, 'one ek एक'],
  [2, 'two do don दो दोन'],
  [3, 'three teen तीन'],
  [4, 'four char chaar चार'],
  [5, 'five paanch panch पांच पाच'],
  [6, 'six chhe saha छह छः सहा'],
  [7, 'seven saat सात'],
  [8, 'eight aath आठ'],
  [9, 'nine nau नौ नऊ'],
  [10, 'ten das daha दस दहा'],
  [11, 'eleven gyarah ग्यारह अकरा'],
  [12, 'twelve barah बारह बारा'],
  [13, 'thirteen तेरह तेरा'],
  [14, 'fourteen चौदह चौदा'],
  [15, 'fifteen pandrah पंद्रह पंधरा'],
  [16, 'sixteen सोलह सोळा'],
  [17, 'seventeen सत्रह सतरा'],
  [18, 'eighteen अठारह अठरा'],
  [19, 'nineteen उन्नीस एकोणीस'],
  [20, 'twenty bees बीस वीस'],
  [21, 'इक्कीस एकवीस'],
  [22, 'बाईस बावीस'],
  [24, 'चौबीस चोवीस'],
  [25, 'pachees pachis पच्चीस पंचवीस'],
  [28, 'अट्ठाईस अठ्ठावीस'],
  [30, 'thirty tees तीस'],
  [32, 'बत्तीस'],
  [35, 'paintees पैंतीस पस्तीस'],
  [36, 'छत्तीस'],
  [40, 'forty chalis चालीस चाळीस'],
  [42, 'बयालीस बेचाळीस'],
  [45, 'paintalis पैंतालीस पंचेचाळीस'],
  [48, 'अड़तालीस अठ्ठेचाळीस'],
  [50, 'fifty pachas pachaas पचास पन्नास'],
  [55, 'pachpan पचपन पंचावन्न'],
  [60, 'sixty saath sath साठ'],
  [65, 'पैंसठ पासष्ट'],
  [70, 'seventy sattar सत्तर'],
  [75, 'pachattar पचहत्तर पंचाहत्तर'],
  [80, 'eighty assi अस्सी ऐंशी'],
  [85, 'पचासी पंच्याऐंशी'],
  [90, 'ninety nabbe नब्बे नव्वद'],
  [95, 'पचानवे पंच्याण्णव'],
  // fractions that are whole words
  [1.5, 'dedh deed डेढ़ दीड'],
  [2.5, 'dhai adhai adich ढाई अढ़ाई अडीच'],
]);

// "साढ़े तीन" = 3.5, "सवा लाख" = 1.25 lakh, "पौने दो" = 1.75
const MODIFIERS = table([
  [0.5, 'sadhe saade sade साढ़े साडे'],
  [0.25, 'sawa sava सवा'],
  [-0.25, 'paune pavne पौने पावणे'],
]);

const SCALES = table([
  [100, 'hundred sau सौ शे शंभर'],
  [1000, 'thousand k hazar hazaar hajar हजार हज़ार थाउजेंड थाउजंड'],
  [100000, 'lakh lakhs lac लाख'],
  [10000000, 'crore karod कोटी करोड़'],
]);

// words that may sit next to an amount without changing it
const FILLERS = table([
  [
    true,
    'a an and aur ani rupees rupee rs inr only about around price is it for per each की का के में मे और आणि रुपये रुपए रुपया रुपयांना रुपयाला किंमत कीमत भाव दाम है आहे ला को प्रति हर प्रत्येक एका जनावर पशु जानवर करीब सुमारे लगभग मला मुझे फक्त सिर्फ',
  ],
]);

// "पाचशे" = 500, "दोनशे" = 200: Marathi writes the hundred joined on
const joinedHundred = word => {
  const stem = word.endsWith(fold('शे')) ? word.slice(0, -fold('शे').length) : '';
  const value = NUMBERS[stem];
  return value >= 2 && value <= 9 ? value * 100 : null;
};

/*
 * Reads tokens into amounts. onWord handles words that are not numbers
 * (units for ages) and returns true when it used them.
 */
const readAmount = (tokens, onWord) => {
  let total = 0;
  let current = null;
  let modifier = 0;
  let unknownBefore = false;

  for (const token of tokens) {
    const digit = /^\d/.test(token);
    const value = digit ? Number(token) : NUMBERS[token] ?? joinedHundred(token);

    if (value !== null && value !== undefined) {
      const next = value + modifier;

      if (current === null) current = next;
      // "five hundred fifty", "fifty five"
      else if (current >= 100 && next < 100) current += next;
      else if (current >= 20 && current % 10 === 0 && next < 10) current += next;
      else return null;

      modifier = 0;
      unknownBefore = false;
    } else if (token in MODIFIERS) {
      modifier = MODIFIERS[token];
    } else if (token in SCALES) {
      // an unknown word before "हजार" was probably a number we missed
      if (current === null && !modifier && unknownBefore) return null;

      const base = current ?? 1 + modifier;
      modifier = 0;

      if (SCALES[token] === 100) current = base * 100;
      else {
        total += base * SCALES[token];
        current = null;
      }
      unknownBefore = false;
    } else if (onWord?.(token, total + (current ?? 0))) {
      total = 0;
      current = null;
      modifier = 0;
      unknownBefore = false;
    } else {
      unknownBefore = !(token in FILLERS);
    }
  }

  if (modifier) return null;

  return { amount: total + (current ?? 0), found: total > 0 || current !== null };
};

// litres of milk: "साडे आठ लीटर" -> 8.5
export const parseSpokenAmount = text => {
  const result = readAmount(tokenize(text));
  return result?.found ? result.amount : null;
};

const SMALL_UNITS = {
  kg: ['gram', 'grams', 'gm', 'ग्राम', 'ग्रॅम'].map(fold),
  litre: ['ml', 'millilitre', 'milliliter', 'मिली', 'मिलीलीटर', 'मिलिलिटर'].map(fold),
};

/*
 * How much of a dairy product: "डेढ़ लीटर" -> 1.5, "250 ग्राम" -> 0.25
 */
// words for loose measure: "दो लीटर" is not two 500 ml packets
const MEASURES = [
  'litre', 'litres', 'liter', 'liters', 'लीटर', 'लिटर', 'kg', 'kilo', 'kilos',
  'किलो', 'gram', 'grams', 'ग्राम', 'ग्रॅम', 'ml', 'मिली',
].map(fold);

export const parseDairyQuantity = (text, unit) => {
  const amount = parseSpokenAmount(text);
  if (amount === null) return null;

  const spoken = tokenize(text);
  const said = words => words.some(word => spoken.includes(word));

  // for packets only a number of packets is clear
  if (unit === 'packet') return said(MEASURES) ? null : amount;

  return said(SMALL_UNITS[unit] || []) ? amount / 1000 : amount;
};

export const isFree = text =>
  /\bfree\b|\bzero\b|muft|मुफ्त|मुफ़्त|फ्री|मोफत|शून्य/i.test(String(text || ''));

export const parseRupees = text => {
  const result = readAmount(tokenize(text));
  if (!result?.found) return null;

  const amount = Math.round(result.amount);
  return amount > 0 ? amount : null;
};

const YEAR_STEMS = ['year', 'yr', 'saal', 'sal', 'साल', 'वर्ष', 'बरस'].map(fold);
const MONTH_STEMS = ['month', 'mahin', 'mahina', 'महीन', 'महिन'].map(fold);

/*
 * "3 साल", "अडीच वर्षांची", "2 years 6 months", "18 महीने" -> months.
 * A bare number means years.
 */
export const parseAgeMonths = text => {
  let months = 0;
  let sawUnit = false;

  const result = readAmount(tokenize(text), (word, amount) => {
    const perUnit = YEAR_STEMS.some(stem => word.startsWith(stem))
      ? 12
      : MONTH_STEMS.some(stem => word.startsWith(stem))
      ? 1
      : null;

    if (!perUnit) return false;

    // "एक साल" is 12 months; a unit on its own adds nothing
    months += amount * perUnit;
    sawUnit = sawUnit || amount > 0;
    return true;
  });

  if (!result) return null;

  if (!sawUnit) {
    if (!result.found) return null;
    months = result.amount * 12;
  } else if (result.found) {
    // "2 साल 6": the trailing number is months
    months += result.amount;
  }

  const rounded = Math.round(months);
  return rounded >= 0 && rounded <= 600 ? rounded : null;
};

const DONT_KNOW = [
  'not sure', 'dont know', "don't know", 'no idea', 'pata nahi', 'maloom nahi',
  'पता नहीं', 'पता नही', 'मालूम नहीं', 'माहित नाही', 'माहीत नाही', 'ठाऊक नाही',
].map(fold);

export const isDontKnow = text => {
  const spoken = fold(text);
  return DONT_KNOW.some(phrase => spoken.includes(phrase));
};
