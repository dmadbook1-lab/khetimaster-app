/*
 * Progress towards free delivery. The limit counts per seller, so this
 * only shows when the whole cart comes from one seller.
 */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PartyPopper, Truck } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { MARKET_COLORS as C, MARKET_SHADOW } from '../market/theme';
import { formatRupees } from '../../utils/marketFormat';

export default function FreeDeliveryBar({ cart }) {
  const { t } = useTranslation();
  const { shipments, subtotal, deliveryFee, freeDeliveryThreshold } = cart;

  if (shipments !== 1 || !freeDeliveryThreshold) return null;

  const unlocked = !deliveryFee;
  const remaining = freeDeliveryThreshold - subtotal;

  // a fee above the limit would mean the server uses another rule
  if (!unlocked && remaining <= 0) return null;

  const progress = unlocked ? 1 : subtotal / freeDeliveryThreshold;
  const Icon = unlocked ? PartyPopper : Truck;

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Icon size={18} color={C.greenDark} strokeWidth={2.3} />
        <Text style={styles.text}>
          {unlocked
            ? t('agriShop.freeDeliveryUnlocked')
            : t('agriShop.addForFreeDelivery', { amount: formatRupees(remaining) })}
        </Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${Math.round(progress * 100)}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 13, borderRadius: 18, backgroundColor: C.white, ...MARKET_SHADOW },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  text: { flex: 1, fontSize: 12.5, fontWeight: '800', color: C.dark },
  track: {
    height: 7,
    marginTop: 10,
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: C.mint,
  },
  fill: { height: '100%', borderRadius: 4, backgroundColor: C.green },
});
