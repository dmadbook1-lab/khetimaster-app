/*
 * Auto-sliding hero banners at the top of the shop. The artwork has no
 * text, so every word is drawn here and follows the app language.
 */
import React, { useEffect, useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { ArrowRight } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { MARKET_COLORS as C } from '../market/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const SIDE = 14;
const SLIDE_WIDTH = SCREEN_WIDTH - SIDE * 2;
const SLIDE_HEIGHT = Math.round(SLIDE_WIDTH * 0.52);
const INTERVAL = 4500;

// category: the slide opens that category, and only shows when it has products
const SLIDES = [
  {
    key: 'inputs',
    category: null,
    image: require('../../assets/shop/hero-inputs.jpg'),
    ratio: 2640 / 1246,
    tint: '#06371B',
    accent: '#FFD166',
  },
  {
    key: 'organic',
    category: 'organic',
    image: require('../../assets/shop/hero-organic.jpg'),
    ratio: 1672 / 941,
    tint: '#12300C',
    accent: '#C7F36B',
  },
  {
    key: 'tools',
    category: 'tools',
    image: require('../../assets/shop/hero-tools.jpg'),
    ratio: 2046 / 768,
    tint: '#08324A',
    accent: '#FFC24B',
  },
];

function Slide({ slide, onPress }) {
  const { t } = useTranslation();
  const title = t(`agriShop.hero.${slide.key}Title`);
  const button = t(`agriShop.hero.${slide.key}Button`);

  return (
    <TouchableOpacity
      activeOpacity={0.94}
      onPress={onPress}
      style={styles.page}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${button}`}
    >
      <View style={[styles.slide, { backgroundColor: slide.tint }]}>
        {/* pinned to the right so the subject is never cropped away */}
        <Image
          source={slide.image}
          resizeMode="cover"
          style={[
            styles.image,
            { width: Math.max(SLIDE_WIDTH, SLIDE_HEIGHT * slide.ratio) },
          ]}
        />
        <LinearGradient
          colors={[`${slide.tint}F7`, `${slide.tint}D1`, `${slide.tint}00`]}
          locations={[0, 0.45, 0.78]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.content}>
          <View style={styles.tag}>
            <Text
              style={[styles.tagText, { color: slide.accent }]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.1}
            >
              {t(`agriShop.hero.${slide.key}Tag`)}
            </Text>
          </View>
          <Text
            style={styles.title}
            numberOfLines={3}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
            maxFontSizeMultiplier={1.1}
          >
            {title}
          </Text>
          <Text style={styles.subtitle} numberOfLines={2} maxFontSizeMultiplier={1.1}>
            {t(`agriShop.hero.${slide.key}Subtitle`)}
          </Text>
          <View style={[styles.button, { backgroundColor: slide.accent }]}>
            <Text style={styles.buttonText} numberOfLines={1} maxFontSizeMultiplier={1.1}>
              {button}
            </Text>
            <ArrowRight size={13} color="#0B2415" strokeWidth={3} />
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default function ShopHeroCarousel({ categories, onSelect }) {
  const { i18n } = useTranslation();
  const listRef = useRef(null);
  const [index, setIndex] = useState(0);
  const [dragging, setDragging] = useState(false);

  const slides = SLIDES.filter(
    s => !s.category || categories.some(c => c.key === s.category && c.count > 0),
  );
  const active = Math.min(index, slides.length - 1);

  useEffect(() => {
    if (dragging || slides.length < 2) return undefined;

    const timer = setTimeout(() => {
      const next = (active + 1) % slides.length;
      listRef.current?.scrollToOffset({
        offset: next * SCREEN_WIDTH,
        animated: true,
      });
      setIndex(next);
    }, INTERVAL);

    return () => clearTimeout(timer);
  }, [active, dragging, slides.length]);

  return (
    <View style={styles.container}>
      <FlatList
        ref={listRef}
        data={slides}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={item => item.key}
        extraData={i18n.language}
        onScrollBeginDrag={() => setDragging(true)}
        onScrollEndDrag={() => setDragging(false)}
        onMomentumScrollEnd={event =>
          setIndex(Math.round(event.nativeEvent.contentOffset.x / SCREEN_WIDTH))
        }
        renderItem={({ item }) => (
          <Slide slide={item} onPress={() => onSelect(item.category)} />
        )}
      />
      {slides.length > 1 && (
        <View style={styles.dots}>
          {slides.map((slide, i) => (
            <View key={slide.key} style={[styles.dot, i === active && styles.dotActive]} />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // full bleed inside the padded list, so paging lines up with the screen
  container: { marginHorizontal: -SIDE, marginTop: 14 },
  page: { width: SCREEN_WIDTH, paddingHorizontal: SIDE },
  slide: { height: SLIDE_HEIGHT, borderRadius: 22, overflow: 'hidden' },
  image: { position: 'absolute', top: 0, right: 0, height: '100%' },
  content: {
    flex: 1,
    width: '62%',
    justifyContent: 'center',
    paddingLeft: 16,
    paddingVertical: 10,
  },
  tag: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  tagText: { fontSize: 9.5, fontWeight: '900', letterSpacing: 0.4 },
  title: {
    marginTop: 7,
    fontSize: 19,
    lineHeight: 24,
    fontWeight: '900',
    color: C.white,
  },
  subtitle: {
    marginTop: 4,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.85)',
  },
  button: {
    marginTop: 10,
    alignSelf: 'flex-start',
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    height: 31,
    borderRadius: 16,
  },
  buttonText: { flexShrink: 1, fontSize: 11.5, fontWeight: '900', color: '#0B2415' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 5, marginTop: 10 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#CBD8D0' },
  dotActive: { width: 18, backgroundColor: C.green },
});
