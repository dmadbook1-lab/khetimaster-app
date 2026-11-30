import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { MARKET_COLORS as C } from '../market/theme';
import { orderStatusLabel } from '../../utils/agriFormat';

const TONES = {
  PENDING: [C.lightAmber, C.amber],
  CONFIRMED: [C.lightBlue, C.blue],
  DISPATCHED: [C.lightBlue, C.blue],
  OUT_FOR_DELIVERY: [C.lightOrange, C.orange],
  DELIVERED: [C.lightGreen, C.greenDark],
  CANCELLED: [C.lightRed, C.red],
};

export default function OrderStatusPill({ status }) {
  useTranslation();
  const [background, color] = TONES[status] || TONES.PENDING;

  return (
    <View style={[styles.pill, { backgroundColor: background }]}>
      <Text style={[styles.text, { color }]}>{orderStatusLabel(status)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { alignSelf: 'flex-start', borderRadius: 8, paddingHorizontal: 9, paddingVertical: 4 },
  text: { fontSize: 11, fontWeight: '900' },
});
