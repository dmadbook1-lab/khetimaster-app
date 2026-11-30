import React from 'react';
import { StyleSheet } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

/*
 * The look of the farm details cards: a soft gradient of one colour, a
 * white rim and a shadow in the same colour (matches the activity cards).
 */
export const SECTION_TONES = {
  green: { soft: ['#D9F5DC', '#F6FCF6'], solid: ['#2FBF62', '#0F7A37'] },
  blue: { soft: ['#D5ECFF', '#F5FAFF'], solid: ['#4C9BFF', '#1D58C8'] },
  teal: { soft: ['#D2F3EE', '#F4FCFB'], solid: ['#22C3B6', '#087A78'] },
  amber: { soft: ['#FFEBBF', '#FFFBF0'], solid: ['#FFAE2B', '#D2660A'] },
  purple: { soft: ['#E6DCFF', '#F8F6FF'], solid: ['#9B6BF5', '#5F2EC4'] },
};

const toneOf = tone => SECTION_TONES[tone] || SECTION_TONES.green;

export default function TintedCard({ tone = 'green', style, children }) {
  const { soft, solid } = toneOf(tone);

  return (
    <LinearGradient
      colors={soft}
      start={{ x: 0, y: 0 }}
      end={{ x: 0.9, y: 1 }}
      style={[styles.card, style, styles.rim, { shadowColor: solid[1] }]}
    >
      {children}
    </LinearGradient>
  );
}

// header icon: white symbol on the card's solid gradient
export function SectionIcon({ tone = 'green', icon: Icon, style }) {
  return (
    <LinearGradient colors={toneOf(tone).solid} style={[styles.icon, style]}>
      <Icon size={20} color="#FFFFFF" strokeWidth={2.3} />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 14, padding: 15, borderRadius: 22 },
  rim: {
    borderWidth: 2,
    borderColor: '#FFFFFF',
    shadowOpacity: 0.18,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 4,
  },
  icon: {
    width: 42,
    height: 42,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },
});
