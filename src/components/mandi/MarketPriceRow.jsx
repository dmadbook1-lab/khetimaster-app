import React, { memo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  ArrowDown,
  ArrowUp,
  Check,
  MapPin,
} from 'lucide-react-native';

import { MARKET_COLORS as C, MARKET_SHADOW } from '../market/theme';
import { formatPerKg, formatQuintal, isPrice } from '../../utils/mandiFormat';
import {useTranslation} from 'react-i18next';

/*
 * One market's price, in plain words. In select mode the row toggles
 * selection for the market comparison.
 */
function MarketPriceRow({
  record,
  average,
  top,
  best = false,
  selectMode = false,
  selected = false,
  onPress,
}) {
  const {t} = useTranslation();
  const difference =
    isPrice(record.modalPrice) && isPrice(average)
      ? Math.round(record.modalPrice - average)
      : null;
  const hasRange = isPrice(record.minPrice) && isPrice(record.maxPrice);
  // length of the bar: this price against the best one on this screen
  const share =
    isPrice(record.modalPrice) && isPrice(top) && top > 0
      ? Math.min(1, Math.max(0.04, record.modalPrice / top))
      : null;
  const above = difference !== null && difference > 0;
  const below = difference !== null && difference < 0;
  const Arrow = above ? ArrowUp : ArrowDown;

  return (
    <TouchableOpacity
      activeOpacity={0.88}
      disabled={!selectMode}
      onPress={onPress}
      style={[
        styles.card,
        best && styles.cardBest,
        selected && styles.cardSelected,
      ]}
    >
      <View style={styles.top}>
        {selectMode && (
          <View style={[styles.check, selected && styles.checkOn]}>
            {selected && <Check size={14} color={C.white} strokeWidth={3} />}
          </View>
        )}

        <View style={styles.flex}>
          {best && <Text style={styles.bestTag}>{t('marketPriceRow.bestPrice')}</Text>}
          <Text style={styles.market} numberOfLines={1}>
            {record.market}
          </Text>
          <View style={styles.inline}>
            <MapPin size={11} color={C.muted} />
            <Text style={styles.place} numberOfLines={1}>
              {[record.district, record.state].filter(Boolean).join(', ')}
            </Text>
          </View>
        </View>

        <View style={styles.priceBox}>
          <Text style={[styles.price, best && styles.priceBest]}>
            {formatQuintal(record.modalPrice)}
          </Text>
          <Text style={styles.unit}>{t('marketPriceRow.perQuintal')}</Text>
          <Text style={styles.perKg}>{formatPerKg(record.modalPrice)}</Text>
        </View>
      </View>

      {share !== null && (
        <View style={styles.track}>
          <View
            style={[
              styles.bar,
              below && styles.barBelow,
              { width: `${share * 100}%` },
            ]}
          />
        </View>
      )}

      <View style={styles.footer}>
        {(above || below) && (
          <View style={[styles.change, above ? styles.upBox : styles.downBox]}>
            <Arrow
              size={13}
              color={above ? '#15803D' : '#B91C1C'}
              strokeWidth={3.5}
            />
            <Text style={[styles.changeText, above ? styles.up : styles.down]}>
              {formatQuintal(Math.abs(difference))}{' '}
              {t(above ? 'mandiVisual.aboveAverage' : 'mandiVisual.belowAverage')}
            </Text>
          </View>
        )}
        {!!record.variety && (
          <Text style={styles.variety} numberOfLines={1}>
            {record.variety}
          </Text>
        )}
      </View>

      {(hasRange || !!record.arrivalDate) && (
        <Text style={styles.date}>
          {[
            hasRange
              ? `${formatQuintal(record.minPrice)} – ${formatQuintal(
                  record.maxPrice,
                )}`
              : '',
            record.arrivalDate,
          ]
            .filter(Boolean)
            .join(' · ')}
        </Text>
      )}
    </TouchableOpacity>
  );
}

export default memo(MarketPriceRow);

const styles = StyleSheet.create({
  price: {
    fontSize: 22,
    fontWeight: '900',
    color: C.dark,
    letterSpacing: -0.4,
  },
  perKg: { fontSize: 13, fontWeight: '900', color: C.green, marginTop: 2 },
  track: {
    height: 10,
    borderRadius: 5,
    backgroundColor: '#E8EEEA',
    marginTop: 11,
    overflow: 'hidden',
  },
  bar: { height: 10, borderRadius: 5, backgroundColor: C.green },
  barBelow: { backgroundColor: '#F59E0B' },
  change: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
  },
  upBox: { backgroundColor: '#DCFCE7' },
  downBox: { backgroundColor: '#FEE2E2' },
  changeText: { fontSize: 11.5, fontWeight: '900' },
  up: { color: '#15803D' },
  down: { color: '#B91C1C' },
  card: {
    backgroundColor: C.white,
    borderRadius: 20,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1.5,
    borderColor: 'transparent',
    ...MARKET_SHADOW,
  },
  cardBest: { borderColor: '#BFE3CC' },
  cardSelected: { borderColor: C.green, backgroundColor: '#F6FCF8' },
  top: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  flex: { flex: 1 },
  check: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: '#C3CDC7',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  checkOn: { backgroundColor: C.green, borderColor: C.green },
  bestTag: {
    alignSelf: 'flex-start',
    fontSize: 10,
    fontWeight: '900',
    color: '#3A2400',
    backgroundColor: C.gold,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 4,
  },
  market: { fontSize: 16, fontWeight: '900', color: C.dark },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  place: { flex: 1, fontSize: 12, fontWeight: '600', color: C.muted },
  priceBox: { alignItems: 'flex-end' },
  priceBest: { color: C.green },
  unit: { fontSize: 10, fontWeight: '700', color: C.muted },
  footer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  variety: {
    fontSize: 11,
    fontWeight: '800',
    color: C.blue,
    backgroundColor: C.lightBlue,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    overflow: 'hidden',
  },
  date: { fontSize: 10.5, fontWeight: '600', color: C.muted, marginTop: 6 },
});
