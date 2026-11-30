import React from 'react';
import { StyleSheet, Text } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { ListChecks, PenLine, Pointer } from 'lucide-react-native';

import { shade } from '../../utils/colorShade';

// kind: single (pick one) | multi (pick many) | tags (type your own)
const ICONS = { single: ListChecks, multi: Pointer, tags: PenLine };

// labels mark required questions with a trailing "*": show it in red
export const markRequired = label => {
  if (typeof label !== 'string' || !label.trim().endsWith('*')) return label;

  return (
    <>
      {label.trim().slice(0, -1)}
      <Text style={styles.required}>*</Text>
    </>
  );
};

/*
 * Soft heading that makes a choice question stand out inside a form
 * card. It is a fading wash of the form's own theme colour.
 */
export default function FieldBanner({ label, kind = 'single', accent }) {
  const Icon = ICONS[kind] || ICONS.single;

  return (
    <LinearGradient
      colors={[`${accent}30`, `${accent}0A`]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={[styles.banner, { borderColor: `${accent}29` }]}
    >
      <LinearGradient colors={[accent, shade(accent, -0.28)]} style={styles.icon}>
        <Icon size={15} color="#FFFFFF" strokeWidth={2.6} />
      </LinearGradient>
      <Text style={styles.label}>{markRequired(label)}</Text>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginTop: 14,
    marginBottom: 11,
    padding: 8,
    borderRadius: 14,
    borderWidth: 1,
  },
  icon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    flex: 1,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '900',
    color: '#151C2B',
  },
  required: { color: '#DC2626' },
});
