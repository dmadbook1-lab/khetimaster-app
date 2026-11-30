import React, { useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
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

/*
 * theme: green | blue | teal | amber. icon is a lucide component.
 * wide lays the card out in one row. badge shows a red count.
 */
export default function HubCard({
  theme = 'green',
  icon: Icon,
  title,
  text,
  badge,
  wide = false,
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

      {badge > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge > 9 ? '9+' : badge}</Text>
        </View>
      )}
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
