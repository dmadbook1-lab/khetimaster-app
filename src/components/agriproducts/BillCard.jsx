import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { InfoRow } from '../market/MarketBits';
import { MARKET_COLORS as C, MARKET_SHADOW } from '../market/theme';
import { formatRupees } from '../../utils/marketFormat';

/* bill: { subtotal, deliveryFee, total, savings? } */
export default function BillCard({ bill }) {
  const { t } = useTranslation();

  return (
    <View style={styles.card}>
      <InfoRow label={t('agriShop.itemsTotal')} value={formatRupees(bill.subtotal)} />
      <InfoRow
        label={t('agriShop.deliveryFee')}
        value={bill.deliveryFee ? formatRupees(bill.deliveryFee) : t('agriShop.free')}
      />
      <View style={styles.totalRow}>
        <Text style={styles.totalLabel}>{t('agriShop.payOnDelivery')}</Text>
        <Text style={styles.totalValue}>{formatRupees(bill.total)}</Text>
      </View>
      {bill.savings > 0 && (
        <Text style={styles.savings}>
          {t('agriShop.youSave', { amount: formatRupees(bill.savings) })}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 14, borderRadius: 18, backgroundColor: C.white, ...MARKET_SHADOW },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderColor: C.border,
  },
  totalLabel: { fontSize: 14, fontWeight: '900', color: C.dark },
  totalValue: { fontSize: 19, fontWeight: '900', color: C.dark },
  savings: { marginTop: 8, fontSize: 12.5, fontWeight: '800', color: C.green },
});
