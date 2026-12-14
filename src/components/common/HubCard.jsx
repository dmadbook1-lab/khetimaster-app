import React, { useRef } from 'react';
import {
  Animated,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { ArrowRight } from 'lucide-react-native';

/*
 * Rich gradient cards, one colour each, so "book", "my bookings", "near
 * me" and "register" can be told apart at a glance. Every gradient runs
 * bright to deep so the white text stays readable.
 */
const THEMES = {
  green: { colors: ['#2FBF62', '#12873F', '#08592A'], deep: '#0B6B31' },
  blue: { colors: ['#4C9BFF', '#2767DB', '#1741A0'], deep: '#1B4DB5' },
  teal: { colors: ['#22C3B6', '#0C8F8A', '#075E63'], deep: '#08716F' },
  amber: { colors: ['#FFAE2B', '#E9730C', '#B24A04'], deep: '#B95205' },
};

// icon tiles of the white "panel" cards: soft tint + strong icon colour
const PANEL_TINTS = {
  green: { bg: '#E3F6F0', fg: '#12957A' },
  blue: { bg: '#E8F0FE', fg: '#2F66D8' },
  rose: { bg: '#FDEAEA', fg: '#D93A3A' },
  amber: { bg: '#FFF5DF', fg: '#E8850C' },
};

// '#0B6B31' + 0.5 -> 'rgba(11,107,49,0.5)'
const fade = (hex, alpha) => {
  const value = parseInt(hex.slice(1), 16);
  return `rgba(${value >> 16},${(value >> 8) & 255},${value & 255},${alpha})`;
};

/*
 * theme: green | blue | teal | amber. icon is a lucide component.
 * wide lays the card out in one row. badge shows a red count.
 *
 * With an image the card becomes a photo card:
 *   variant "overlay" - photo fading into the theme colour, white text
 *   variant "panel"   - photo on top, dark text on white below
 *                       (theme: green | blue | rose | amber; amber is a
 *                       filled call-to-action with the text as a button)
 */
export default function HubCard({
  theme = 'green',
  icon: Icon,
  title,
  text,
  badge,
  wide = false,
  image,
  variant = 'overlay',
  onPress,
}) {
  const { colors, deep } = THEMES[theme] || THEMES.green;
  const scale = useRef(new Animated.Value(1)).current;

  const pressTo = toValue =>
    Animated.spring(scale, {
      toValue,
      friction: 6,
      tension: 180,
      useNativeDriver: true,
    }).start();

  // white tile with a faint wash of the card colour
  const icon = (
    <View style={styles.iconHalo}>
      <LinearGradient colors={['#FFFFFF', '#EEF6F4']} style={styles.icon}>
        <Icon size={23} color={deep} strokeWidth={2.4} />
      </LinearGradient>
    </View>
  );

  const arrow = (
    <View style={styles.arrow}>
      <ArrowRight size={15} color={deep} strokeWidth={3} />
    </View>
  );

  const labels = (
    <View style={wide ? styles.wideLabels : styles.labels}>
      <Text style={styles.title} numberOfLines={2}>
        {title}
      </Text>
      {!!text && (
        <Text style={styles.text} numberOfLines={2}>
          {text}
        </Text>
      )}
    </View>
  );

  const badgeView = badge > 0 && (
    <View style={styles.badge}>
      <Text style={styles.badgeText}>{badge > 9 ? '9+' : badge}</Text>
    </View>
  );

  if (image && variant === 'panel') {
    const tint = PANEL_TINTS[theme] || PANEL_TINTS.green;
    const filled = theme === 'amber';

    return (
      <Animated.View
        style={[
          styles.wrap,
          styles.panelWrap,
          filled && styles.panelWrapFilled,
          { transform: [{ scale }] },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          onPress={onPress}
          onPressIn={() => pressTo(0.96)}
          onPressOut={() => pressTo(1)}
          style={styles.press}
        >
          <LinearGradient
            colors={filled ? ['#FFC93C', '#F89A14'] : ['#FFFFFF', '#FFFFFF']}
            style={[styles.panel, filled && styles.panelFilled]}
          >
            <View style={[styles.panelPhoto, filled && styles.panelPhotoFilled]}>
              <Image source={image} style={styles.fill} resizeMode="cover" />
              {!filled && (
                <LinearGradient
                  pointerEvents="none"
                  colors={['rgba(255,255,255,0)', '#FFFFFF']}
                  style={styles.panelFade}
                />
              )}
              <View
                style={[
                  styles.panelIcon,
                  filled && styles.panelIconFilled,
                  { backgroundColor: tint.bg },
                ]}
              >
                <Icon size={24} color={tint.fg} strokeWidth={2.2} />
              </View>
            </View>

            <View style={styles.panelBody}>
              <Text style={styles.panelTitle} numberOfLines={2}>
                {title}
              </Text>
              {!!text && !filled && (
                <Text style={styles.panelText} numberOfLines={1}>
                  {text}
                </Text>
              )}
              {filled && (
                <View style={styles.panelButton}>
                  <Text style={styles.panelButtonText} numberOfLines={1}>
                    {text}
                  </Text>
                  <ArrowRight size={14} color="#3A2300" strokeWidth={2.6} />
                </View>
              )}
            </View>
          </LinearGradient>
        </Pressable>
        {badgeView}
      </Animated.View>
    );
  }

  if (image) {
    return (
      <Animated.View
        style={[
          styles.wrap,
          wide && styles.wrapWide,
          { backgroundColor: deep, shadowColor: deep, transform: [{ scale }] },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          onPress={onPress}
          onPressIn={() => pressTo(0.96)}
          onPressOut={() => pressTo(1)}
          style={styles.press}
        >
          <View style={[styles.photoCard, { backgroundColor: deep }]}>
            <Image source={image} style={styles.photo} resizeMode="cover" />
            {/* colour wash behind the icon, solid colour behind the text */}
            <LinearGradient
              pointerEvents="none"
              colors={[fade(deep, 0.7), fade(deep, 0)]}
              start={{ x: 0, y: 0.3 }}
              end={{ x: 0.65, y: 0.5 }}
              style={styles.cover}
            />
            <LinearGradient
              pointerEvents="none"
              colors={[
                fade(deep, 0),
                fade(deep, 0),
                fade(deep, 0.82),
                fade(deep, 1),
              ]}
              locations={[0, 0.36, 0.64, 0.82]}
              style={styles.cover}
            />
            <View style={styles.photoContent}>
              <View style={styles.top}>
                {icon}
                {arrow}
              </View>
              {labels}
            </View>
          </View>
        </Pressable>
        {badgeView}
      </Animated.View>
    );
  }

  return (
    <Animated.View
      style={[
        styles.wrap,
        wide && styles.wrapWide,
        { backgroundColor: deep, shadowColor: deep, transform: [{ scale }] },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        onPressIn={() => pressTo(0.96)}
        onPressOut={() => pressTo(1)}
        style={styles.press}
      >
        <LinearGradient
          colors={colors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.card}
        >
          {/* decoration: soft circles, a large faded icon and a gloss */}
          <View style={styles.orbLarge} pointerEvents="none" />
          <View style={styles.orbSmall} pointerEvents="none" />
          <View
            style={[styles.watermark, wide && styles.watermarkWide]}
            pointerEvents="none"
          >
            <Icon size={86} color="#FFFFFF" strokeWidth={1.5} />
          </View>
          <LinearGradient
            pointerEvents="none"
            colors={['rgba(255,255,255,0.24)', 'rgba(255,255,255,0)']}
            style={styles.gloss}
          />

          {wide ? (
            <View style={styles.wideRow}>
              {icon}
              {labels}
              {arrow}
            </View>
          ) : (
            <View style={styles.column}>
              <View style={styles.top}>
                {icon}
                {arrow}
              </View>
              {labels}
            </View>
          )}
        </LinearGradient>
      </Pressable>

      {badgeView}
    </Animated.View>
  );
}

const RADIUS = 24;

const styles = StyleSheet.create({
  wrap: {
    width: '47.8%',
    flexGrow: 1,
    borderRadius: RADIUS,
    shadowOpacity: 0.34,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 7 },
    elevation: 7,
  },
  wrapWide: { width: '100%' },
  press: { flexGrow: 1 },
  card: {
    flexGrow: 1,
    borderRadius: RADIUS,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    overflow: 'hidden',
  },
  orbLarge: {
    position: 'absolute',
    top: -46,
    right: -30,
    width: 118,
    height: 118,
    borderRadius: 59,
    backgroundColor: 'rgba(255,255,255,0.11)',
  },
  orbSmall: {
    position: 'absolute',
    bottom: -34,
    left: -22,
    width: 74,
    height: 74,
    borderRadius: 37,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  watermark: {
    position: 'absolute',
    right: -12,
    bottom: -16,
    opacity: 0.15,
    transform: [{ rotate: '-12deg' }],
  },
  watermarkWide: { right: 52, bottom: -26 },
  gloss: { position: 'absolute', top: 0, left: 0, right: 0, height: 52 },
  column: { flexGrow: 1, minHeight: 146, padding: 14 },
  wideRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 15,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  iconHalo: {
    padding: 4,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrow: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.95)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  labels: { marginTop: 'auto' },
  wideLabels: { flex: 1 },
  title: {
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.2,
    textShadowColor: 'rgba(0,0,0,0.22)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  text: {
    marginTop: 2,
    fontSize: 11.5,
    lineHeight: 15,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.92)',
  },
  cover: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  fill: { width: '100%', height: '100%' },

  photoCard: {
    flexGrow: 1,
    borderRadius: RADIUS,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
  },
  photo: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '82%',
  },
  photoContent: { flexGrow: 1, minHeight: 156, padding: 11 },

  panelWrap: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#0F2E28',
    shadowOpacity: 0.12,
    elevation: 4,
  },
  panelWrapFilled: { backgroundColor: '#F89A14', shadowColor: '#B95205' },
  panel: {
    flexGrow: 1,
    borderRadius: RADIUS,
    borderWidth: 1,
    borderColor: '#EDF3F2',
    overflow: 'hidden',
  },
  panelFilled: { padding: 4, borderColor: 'rgba(255,255,255,0.4)' },
  panelPhoto: { width: '100%', aspectRatio: 2 },
  panelPhotoFilled: { borderRadius: RADIUS - 5, overflow: 'hidden' },
  panelFade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 18,
  },
  // top corner, fully hiding the corner of the photo
  panelIcon: {
    position: 'absolute',
    top: 5,
    left: 7,
    width: 50,
    height: 50,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  panelIconFilled: { top: 2, left: 4, width: 52, height: 52 },
  panelBody: {
    flexGrow: 1,
    paddingHorizontal: 12,
    paddingTop: 7,
    paddingBottom: 12,
  },
  panelTitle: {
    marginBottom: 6,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '900',
    color: '#101828',
    letterSpacing: -0.2,
  },
  panelText: {
    marginTop: -3,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  panelButton: {
    marginTop: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    minHeight: 32,
    paddingHorizontal: 8,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.55)',
  },
  panelButtonText: {
    flexShrink: 1,
    fontSize: 12,
    fontWeight: '900',
    color: '#3A2300',
  },

  badge: {
    position: 'absolute',
    top: -6,
    right: -4,
    minWidth: 23,
    height: 23,
    paddingHorizontal: 5,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 10,
  },
  badgeText: { color: '#FFFFFF', fontSize: 11, fontWeight: '900' },
});
