import {
  findLivestockInSpeech,
  matchVoiceIntent,
} from '../src/utils/voiceIntentMatcher';
import {
  isDontKnow,
  parseAgeMonths,
  parseRupees,
  parseSpokenAmount,
} from '../src/utils/voiceLivestock';

const route = text => {
  const result = matchVoiceIntent(text);
  const id = result.type === 'command' ? result.id : result.type;
  return [id, result.params?.category ?? null];
};

describe('selling an animal', () => {
  test.each([
    ['I want to sell my cow', 'cow'],
    ['sell my goats', 'goat'],
    ['मुझे अपनी गाय बेचनी है', 'cow'],
    ['भैंस बेचना है', 'buffalo'],
    ['गाय बेचने गया था', 'cow'],
    ['मेरे बैल बेचने हैं', 'bullock'],
    ['mujhe meri bhains bechni hai', 'buffalo'],
    ['मला माझी म्हैस विकायची आहे', 'buffalo'],
    ['गाय विकायची आहे', 'cow'],
    ['शेळ्या विकायच्या आहेत', 'goat'],
    ['मी माझा बैल विकतो', 'bullock'],
    ['मेंढी विक्री', 'sheep'],
    ['गायीचं वासरू विकायचं आहे', 'calf'],
    ['पशु बेचना है', null],
    ['जनावरे विकायची आहेत', null],
  ])('%s', (text, category) => {
    expect(route(text)).toEqual(['livestock-sell', category]);
  });
});

describe('buying and browsing animals', () => {
  test.each([
    ['I want to buy a buffalo', 'buffalo'],
    ['गाय खरीदनी है', 'cow'],
    ['मला शेळी विकत घ्यायची आहे', 'goat'],
    ['बैल खरेदी करायचा आहे', 'bullock'],
    ['पशु बाजार दिखाओ', null],
    ['जनावरांचा बाजार उघडा', null],
    ['open cattle market', null],
  ])('%s', (text, category) => {
    expect(route(text)).toEqual(['livestock-buy', category]);
  });
});

describe('other requests that mention an animal', () => {
  test.each([
    ['माझी गाय आजारी आहे रोग झाला', 'doctor'],
    ['माझ्या गायीला डॉक्टर हवा', 'doctor'],
    ['गाय के लिए डॉक्टर चाहिए', 'doctor'],
    ['मला माझे पीक विकायचे आहे', 'trade'],
    ['फसल बेचनी है', 'trade'],
  ])('%s -> %s', (text, id) => {
    expect(route(text)[0]).toBe(id);
  });

  test.each([
    'गाय का दूध बेचना है',
    'पशु आहार खरीदना है',
    'गाईचे शेणखत विकायचे आहे',
    'बैलगाडी विकायची आहे',
    'I want to buy cattle feed',
    // "went" is spelt almost like "cow"
    'ट्रैक्टर बेचने गया था',
    'सोयाबीन खरीदने गई',
  ])('%s is not trading an animal', text => {
    expect(route(text)[0]).not.toMatch(/^livestock/);
  });
});

describe('animal named in the market voice search', () => {
  test('category, any animal, or none', () => {
    expect(findLivestockInSpeech('मुर्रा भैंस')).toEqual({ category: 'buffalo' });
    expect(findLivestockInSpeech('जनावरे')).toEqual({ category: null });
    expect(findLivestockInSpeech('cow milk')).toBeNull();
    expect(findLivestockInSpeech('soybean')).toBeNull();
  });
});

describe('parseRupees', () => {
  test.each([
    ['65000', 65000],
    ['65,000 रुपये', 65000],
    ['sixty thousand', 60000],
    ['fifty five thousand rupees', 55000],
    ['50 हजार', 50000],
    ['साठ हजार रुपये', 60000],
    ['पैंतालीस हज़ार', 45000],
    ['पंचावन्न हजार', 55000],
    ['डेढ़ लाख', 150000],
    ['दीड लाख', 150000],
    ['ढाई लाख', 250000],
    ['साडे तीन हजार', 3500],
    ['साढ़े सात हजार', 7500],
    ['सवा लाख', 125000],
    ['एक लाख बीस हजार', 120000],
    ['१ लाख २० हजार', 120000],
    ['1.5 lakh', 150000],
    ['50k', 50000],
    ['आठ हजार पाचशे', 8500],
    ['पांच सौ', 500],
    ['हजार रुपये', 1000],
    ['मुझे सत्तर हजार चाहिए', 70000],
  ])('%s -> %d', (text, amount) => {
    expect(parseRupees(text)).toBe(amount);
  });

  // ask again rather than list the animal at the wrong price
  test.each([
    '',
    'पता नहीं',
    'सैंतीस हजार', // number word not in the list
    'दो तीन हजार',
  ])('"%s" -> null', text => {
    expect(parseRupees(text)).toBeNull();
  });
});

describe('parseAgeMonths', () => {
  test.each([
    ['3', 36],
    ['तीन साल', 36],
    ['चार वर्षे', 48],
    ['अडीच वर्षांची', 30],
    ['साडे तीन वर्ष', 42],
    ['डेढ़ साल', 18],
    ['18 महीने', 18],
    ['आठ महिन्यांचा', 8],
    ['2 years 6 months', 30],
    ['दो साल 6', 30],
    ['पाँच साल', 60],
  ])('%s -> %d months', (text, months) => {
    expect(parseAgeMonths(text)).toBe(months);
  });

  test.each(['', 'पता नहीं', '90 साल'])('"%s" -> null', text => {
    expect(parseAgeMonths(text)).toBeNull();
  });
});

describe('milk and unknown answers', () => {
  test('litres', () => {
    expect(parseSpokenAmount('दस लीटर')).toBe(10);
    expect(parseSpokenAmount('साडे आठ लिटर')).toBe(8.5);
    expect(parseSpokenAmount('शून्य')).toBe(0);
  });

  test('dont know', () => {
    expect(isDontKnow('माहित नाही')).toBe(true);
    expect(isDontKnow('पता नहीं')).toBe(true);
    expect(isDontKnow('गीर')).toBe(false);
  });
});
