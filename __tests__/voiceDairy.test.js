import { findDairyInSpeech, matchVoiceIntent } from '../src/utils/voiceIntentMatcher';
import { isFree, parseDairyQuantity } from '../src/utils/voiceLivestock';
import { deliveryFeeFor, isStep, nextQuantity } from '../src/utils/dairyData';

const route = text => {
  const result = matchVoiceIntent(text);
  const id = result.type === 'command' ? result.id : result.type;
  return [id, result.params?.category ?? null];
};

describe('buying dairy', () => {
  test.each([
    ['I want to buy milk', 'milk'],
    ['I need paneer', 'paneer'],
    ['मुझे दूध चाहिए', 'milk'],
    ['घी खरीदना है', 'ghee'],
    ['पनीर मंगवाना है', 'paneer'],
    ['मला तूप पाहिजे', 'ghee'],
    ['दही हवे आहे', 'curd'],
    ['मला ताक विकत घ्यायचे आहे', 'buttermilk'],
    ['लोणी मागवा', 'butter'],
    ['देसी घी', 'ghee'],
    ['दूध ऑर्डर करना है', 'milk'],
    ['डेयरी खोलो', null],
    ['दुग्धजन्य पदार्थ दाखवा', null],
    ['open dairy shop', null],
  ])('%s', (text, category) => {
    expect(route(text)).toEqual(['dairy', category]);
  });
});

describe('selling dairy and orders', () => {
  test.each([
    ['I want to sell milk', 'dairy-sell'],
    ['मुझे दूध बेचना है', 'dairy-sell'],
    ['गाय का दूध बेचना है', 'dairy-sell'],
    ['मला तूप विकायचे आहे', 'dairy-sell'],
    ['डेयरी विक्रेता बनना है', 'dairy-sell'],
    ['मेरी डेयरी', 'dairy-sell'],
    ['माझी डेअरी दाखवा', 'dairy-sell'],
    ['my milk orders', 'dairy-orders'],
    ['मेरे दूध के ऑर्डर दिखाओ', 'dairy-orders'],
    ['माझे डेअरी ऑर्डर', 'dairy-orders'],
  ])('%s -> %s', (text, id) => {
    expect(route(text)[0]).toBe(id);
  });
});

describe('not a dairy request', () => {
  test.each([
    'मेरी गाय दूध कम दे रही है क्या करूं',
    'माझ्या गायीला डॉक्टर हवा दूध देत नाही',
    'पशु आहार खरीदना है',
    'दूध निकालने की मशीन चाहिए',
    'डेयरी लोन चाहिए',
    'मावा साठी औषध पाहिजे',
    // "तक" (until) is spelt almost like "ताक" (buttermilk)
    'कल तक चाहिए',
    'फसल बेचनी है',
  ])('%s', text => {
    expect(route(text)[0]).not.toMatch(/^dairy/);
  });

  test('animals are still traded as animals', () => {
    expect(route('मुझे अपनी गाय बेचनी है')).toEqual(['livestock-sell', 'cow']);
  });
});

describe('dairy product in the voice search', () => {
  test('one product, general dairy, or none', () => {
    expect(findDairyInSpeech('मुझे घी चाहिए')).toEqual({ category: 'ghee' });
    expect(findDairyInSpeech('डेयरी')).toEqual({ category: null });
    expect(findDairyInSpeech('सोयाबीन')).toBeNull();
  });
});

describe('spoken quantities', () => {
  test.each([
    ['दो लीटर', 'litre', 2],
    ['डेढ़ लीटर', 'litre', 1.5],
    ['आधा किलो', 'kg', 0.5],
    ['अर्धा लिटर', 'litre', 0.5],
    ['पाव किलो', 'kg', 0.25],
    ['साडे तीन लिटर', 'litre', 3.5],
    ['250 ग्राम', 'kg', 0.25],
    ['पाचशे ग्रॅम', 'kg', 0.5],
    ['500 ml', 'litre', 0.5],
    ['twenty litres', 'litre', 20],
    ['3', 'packet', 3],
  ])('%s (%s) -> %d', (text, unit, quantity) => {
    expect(parseDairyQuantity(text, unit)).toBe(quantity);
  });

  test.each(['दो लीटर', 'आधा किलो', '500 ml'])(
    '"%s" is not a number of packets',
    text => {
      expect(parseDairyQuantity(text, 'packet')).toBeNull();
    },
  );

  test('nothing heard', () => {
    expect(parseDairyQuantity('पता नहीं', 'kg')).toBeNull();
  });

  test('free delivery', () => {
    expect(['free', 'मुफ़्त', 'फ्री', 'मोफत'].every(isFree)).toBe(true);
    expect(isFree('तीस रुपये')).toBe(false);
  });
});

describe('dairy rules', () => {
  const product = { unit: 'litre', minOrder: 1, stock: 3.5 };

  test('quantity moves in steps between minimum and stock', () => {
    expect(nextQuantity(1, -1, product)).toBe(1);
    expect(nextQuantity(3.5, 1, product)).toBe(3.5);
    expect(nextQuantity(1, 1, product)).toBe(1.5);
    expect(isStep(0.3, 'litre')).toBe(false);
    expect(isStep(0.75, 'kg')).toBe(true);
  });

  test('delivery fee', () => {
    const seller = { deliveryFee: 30, freeDeliveryAbove: 500 };
    expect(deliveryFeeFor(seller, 499, 'DELIVERY')).toBe(30);
    expect(deliveryFeeFor(seller, 500, 'DELIVERY')).toBe(0);
    expect(deliveryFeeFor(seller, 100, 'PICKUP')).toBe(0);
  });
});
