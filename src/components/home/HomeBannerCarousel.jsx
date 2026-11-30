import React, {useEffect, useRef, useState} from 'react';
import {
  FlatList,
  ImageBackground,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {useTranslation} from 'react-i18next';
import {ArrowRight} from 'lucide-react-native';

// the artwork is about 2043 x 770
const IMAGE_RATIO = 2043 / 770;
// card width the text sizes were chosen for (390pt phone minus padding)
const BASE_CARD_WIDTH = 347;
const AUTO_SCROLL_INTERVAL = 3500;

// text-free artwork: the words are drawn by the app so they can be
// translated (homeBanners.<key>.title / subtitle / button)
const BANNERS = [
  {
    key: 'dairy',
    image: require('../../assets/homescreen/banners/banner-dairy.jpg'),
    route: 'DairyHome',
  },
  {
    key: 'labour',
    image: require('../../assets/homescreen/banners/banner-labour.jpg'),
    route: 'LabourBooking',
  },
  {
    key: 'machinery',
    image: require('../../assets/homescreen/banners/banner-machinery.jpg'),
    route: 'TractorBooking',
  },
  {
    key: 'doctor',
    image: require('../../assets/homescreen/banners/banner-doctor.jpg'),
    route: 'DoctorMain',
  },
  {
    key: 'nursery',
    image: require('../../assets/homescreen/banners/banner-nursery.jpg'),
    route: 'NurseryHome',
  },
];

// text and button scale with the card, so they always fit the artwork
const makeSizes = cardWidth => {
  const k = Math.max(0.8, Math.min(cardWidth / BASE_CARD_WIDTH, 1.25));

  return {
    content: {paddingLeft: 14 * k, paddingVertical: 8 * k},
    title: {fontSize: 16 * k, lineHeight: 20.5 * k},
    subtitle: {marginTop: 2 * k, fontSize: 10 * k, lineHeight: 13.5 * k},
    button: {
      marginTop: 7 * k,
      gap: 6 * k,
      paddingLeft: 4 * k,
      paddingRight: 12 * k,
      paddingVertical: 4 * k,
      borderRadius: 16 * k,
    },
    arrow: {width: 19 * k, height: 19 * k, borderRadius: 10 * k},
    arrowSize: Math.round(12 * k),
    buttonText: {fontSize: 10.5 * k},
  };
};

function BannerSlide({item, width, onPress}) {
  const {t} = useTranslation();
  const s = makeSizes(width);
  const title = t(`homeBanners.${item.key}.title`);
  const subtitle = t(`homeBanners.${item.key}.subtitle`);
  const button = t(`homeBanners.${item.key}.button`);

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${button}`}
      activeOpacity={0.92}
      onPress={onPress}
      style={[styles.banner, {width, height: width / IMAGE_RATIO}]}>
      <ImageBackground
        source={item.image}
        resizeMode="cover"
        style={styles.image}>
        {/* soft white wash on the left so the text reads on any photo */}
        <LinearGradient
          pointerEvents="none"
          colors={[
            'rgba(255,255,255,0.94)',
            'rgba(255,255,255,0.78)',
            'rgba(255,255,255,0)',
          ]}
          locations={[0, 0.42, 0.66]}
          start={{x: 0, y: 0.5}}
          end={{x: 1, y: 0.5}}
          style={StyleSheet.absoluteFill}
        />

        <View style={[styles.content, s.content]}>
          <Text
            style={[styles.title, s.title]}
            numberOfLines={2}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
            maxFontSizeMultiplier={1.1}>
            {title}
          </Text>
          <Text
            style={[styles.subtitle, s.subtitle]}
            numberOfLines={2}
            maxFontSizeMultiplier={1.1}>
            {subtitle}
          </Text>

          <LinearGradient
            colors={['#17803A', '#0B4F22']}
            style={[styles.button, s.button]}>
            <View style={[styles.arrow, s.arrow]}>
              <ArrowRight size={s.arrowSize} color="#0B5A27" strokeWidth={3.2} />
            </View>
            <Text
              style={[styles.buttonText, s.buttonText]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.1}>
              {button}
            </Text>
          </LinearGradient>
        </View>
      </ImageBackground>
    </TouchableOpacity>
  );
}

export default function HomeBannerCarousel({navigation}) {
  const {i18n} = useTranslation();
  const listRef = useRef(null);
  const [cardWidth, setCardWidth] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!cardWidth) return undefined;

    const timer = setInterval(() => {
      setActiveIndex(previous => {
        const next = (previous + 1) % BANNERS.length;
        listRef.current?.scrollToIndex({
          index: next,
          animated: true,
        });
        return next;
      });
    }, AUTO_SCROLL_INTERVAL);

    return () => clearInterval(timer);
  }, [cardWidth]);

  const onMomentumScrollEnd = event => {
    if (!cardWidth) return;
    const nextIndex = Math.round(event.nativeEvent.contentOffset.x / cardWidth);
    setActiveIndex(Math.max(0, Math.min(nextIndex, BANNERS.length - 1)));
  };

  return (
    <View
      style={styles.container}
      onLayout={event => setCardWidth(Math.round(event.nativeEvent.layout.width))}>
      {cardWidth > 0 && (
        <FlatList
          ref={listRef}
          data={BANNERS}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          decelerationRate="fast"
          snapToInterval={cardWidth}
          snapToAlignment="start"
          keyExtractor={item => item.route}
          onMomentumScrollEnd={onMomentumScrollEnd}
          getItemLayout={(_, index) => ({
            length: cardWidth,
            offset: cardWidth * index,
            index,
          })}
          extraData={i18n.language}
          renderItem={({item}) => (
            <BannerSlide
              item={item}
              width={cardWidth}
              onPress={() => navigation.navigate(item.route)}
            />
          )}
        />
      )}

      <View style={styles.dots}>
        {BANNERS.map((item, index) => (
          <View
            key={item.route}
            style={[
              styles.dot,
              index === activeIndex && styles.activeDot,
            ]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginTop: 10,
  },
  banner: {
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#E2E8F0',
  },
  image: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
  },
  content: {
    width: '53%',
  },
  title: {
    color: '#0B4A1F',
    fontWeight: '900',
    letterSpacing: -0.2,
  },
  subtitle: {
    color: '#1F2937',
    fontWeight: '700',
  },
  button: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
  },
  arrow: {
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    flexShrink: 1,
    color: '#FFFFFF',
    fontWeight: '900',
  },
  dots: {
    height: 12,
    marginTop: 8,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 5,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#CBD5E1',
  },
  activeDot: {
    width: 16,
    backgroundColor: '#16883E',
  },
});
