import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { Check } from 'lucide-react-native';

import { shade } from '../../utils/colorShade';

/*
 * Answer chip for the registration and booking forms, in the form's own
 * accent colour: a soft wash with an empty ring when idle, a gradient
 * with a ticked ring when picked.
 */
export default function ChoiceChip({ label, accent, selected, onPress }) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      activeOpacity={0.82}
      onPress={onPress}
      style={[
        styles.wrap,
        selected && [styles.lifted, { backgroundColor: accent, shadowColor: accent }],
      ]}
    >
      <LinearGradient
        colors={
          selected ? [accent, shade(accent, -0.28)] : ['#FFFFFF', `${accent}17`]
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={[
          styles.chip,
          { borderColor: selected ? shade(accent, -0.28) : `${accent}4D` },
        ]}
      >
        <View
          style={[
            styles.ring,
            selected ? styles.ringOn : { borderColor: `${accent}73` },
          ]}
        >
          {selected && <Check size={11} color={accent} strokeWidth={4} />}
        </View>
        <Text style={[styles.text, selected && styles.textSelected]}>
          {label}
        </Text>
      </LinearGradient>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrap: { maxWidth: '100%', borderRadius: 14 },
  lifted: {
    shadowOpacity: 0.3,
    shadowRadius: 7,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    minHeight: 42,
    paddingLeft: 10,
    paddingRight: 14,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1.4,
  },
  ring: {
    width: 17,
    height: 17,
    borderRadius: 9,
    borderWidth: 1.6,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringOn: { borderColor: '#FFFFFF' },
  text: { flexShrink: 1, fontSize: 13, fontWeight: '800', color: '#1F2937' },
  textSelected: { color: '#FFFFFF', fontWeight: '900' },
});
