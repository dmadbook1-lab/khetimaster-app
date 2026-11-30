import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { ArrowUpDown, Check, Plus } from 'lucide-react-native';

import { MARKET_COLORS as C } from '../market/theme';

const SOLID = [C.green, C.greenDeep];
const IDLE = ['#FFFFFF', '#EAF7EF'];

/*
 * Pill used by filter rows: soft green when idle, deep green gradient
 * when selected.
 */
export function FilterPill({ label, selected, leading, onPress, style }) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      activeOpacity={0.82}
      onPress={onPress}
      style={[styles.wrap, selected && styles.wrapOn, style]}
    >
      <LinearGradient
        colors={selected ? SOLID : IDLE}
        style={[styles.pill, selected && styles.pillOn]}
      >
        {leading}
        <Text style={[styles.text, selected && styles.textOn]}>{label}</Text>
      </LinearGradient>
    </TouchableOpacity>
  );
}

// an on / off filter such as "near me" or "delivery"
export function ToggleChip({ label, active, onPress, style }) {
  const Icon = active ? Check : Plus;

  return (
    <FilterPill
      label={label}
      selected={active}
      onPress={onPress}
      style={style}
      leading={
        <View style={[styles.mark, active && styles.markOn]}>
          <Icon size={11} color={active ? C.green : C.white} strokeWidth={4} />
        </View>
      }
    />
  );
}

// tap to move to the next sort order
export function SortButton({ label, onPress }) {
  return (
    <FilterPill
      label={label}
      onPress={onPress}
      leading={<ArrowUpDown size={14} color={C.green} strokeWidth={2.8} />}
    />
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignSelf: 'flex-start',
    borderRadius: 20,
    backgroundColor: C.white,
    shadowColor: C.greenDeep,
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  wrapOn: { backgroundColor: C.greenDeep, shadowOpacity: 0.3, elevation: 4 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 38,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1.2,
    borderColor: `${C.green}40`,
  },
  pillOn: { borderColor: C.greenDeep },
  mark: {
    width: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: C.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markOn: { backgroundColor: C.white },
  text: { fontSize: 12.5, fontWeight: '800', color: '#1F3A2A' },
  textOn: { color: C.white, fontWeight: '900' },
});
