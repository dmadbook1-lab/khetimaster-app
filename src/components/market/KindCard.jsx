import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { Check } from 'lucide-react-native';

import { MARKET_COLORS as C } from './theme';

/*
 * Picture tile for a listing type, tinted with that type's colour. The
 * picked one gets a solid footer and a tick. image or icon.
 */
export default function KindCard({
  label,
  tagline,
  image,
  imageMode,
  icon,
  color,
  bg,
  selected,
  disabled,
  imageHeight = 62,
  onPress,
}) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected, disabled: !!disabled }}
      activeOpacity={0.88}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.wrap,
        { shadowColor: color, borderColor: selected ? color : `${color}38` },
        selected && styles.wrapOn,
        disabled && styles.disabled,
      ]}
    >
      <LinearGradient colors={['#FFFFFF', bg]} style={styles.card}>
        <View
          style={[styles.imageBox, { height: imageHeight, backgroundColor: bg }]}
        >
          {image ? (
            <Image
              source={image}
              resizeMode={imageMode}
              style={[styles.image, imageMode === 'contain' && styles.contain]}
            />
          ) : (
            icon
          )}
        </View>

        <View style={[styles.footer, selected && { backgroundColor: color }]}>
          <Text
            style={[styles.label, selected && styles.onColor]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {label}
          </Text>
          <Text
            style={[styles.tagline, selected && styles.onColor]}
            numberOfLines={2}
          >
            {tagline}
          </Text>
        </View>
      </LinearGradient>

      {selected && (
        <View style={[styles.tick, { backgroundColor: color }]}>
          <Check size={12} color={C.white} strokeWidth={4} />
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 1.5,
    backgroundColor: C.white,
    shadowOpacity: 0.16,
    shadowRadius: 9,
    shadowOffset: { width: 0, height: 5 },
    elevation: 3,
  },
  wrapOn: { borderWidth: 2, shadowOpacity: 0.34, elevation: 6 },
  disabled: { opacity: 0.45 },
  card: { flexGrow: 1, borderRadius: 16, padding: 5 },
  imageBox: {
    borderRadius: 13,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: { width: '100%', height: '100%' },
  contain: { transform: [{ scale: 0.9 }] },
  footer: {
    flexGrow: 1,
    marginTop: 5,
    paddingVertical: 5,
    paddingHorizontal: 3,
    borderRadius: 11,
  },
  label: {
    fontSize: 12,
    fontWeight: '900',
    color: C.dark,
    textAlign: 'center',
  },
  tagline: {
    marginTop: 1,
    fontSize: 9,
    lineHeight: 12,
    fontWeight: '700',
    color: C.muted,
    textAlign: 'center',
  },
  onColor: { color: C.white },
  tick: {
    position: 'absolute',
    top: -7,
    right: -5,
    width: 23,
    height: 23,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: C.white,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
  },
});
