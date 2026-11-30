import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Svg, {
  Circle,
  Defs,
  Path,
  Stop,
  LinearGradient as SvgGradient,
} from 'react-native-svg';
import {
  Crown,
  IndianRupee,
  MapPin,
  Minus,
  TrendingDown,
  TrendingUp,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { MARKET_COLORS as C } from '../market/theme';
import { FilterPill } from '../common/FilterControls';
import { formatQuintal, isPrice, priceTrend } from '../../utils/mandiFormat';

/*
 * Charts for farmers on small phones: big shapes, colours and arrows
 * carry the meaning, every point or bar has its price written on it, and
 * there are no axes to decode.
 */

/*
|--------------------------------------------------------------------------
| PRICE METER
|--------------------------------------------------------------------------
| Where today's average sits between the lowest and highest price.
*/

export function PriceMeter({ min, average, max }) {
  const { t } = useTranslation();

  if (!isPrice(min) || !isPrice(max) || !isPrice(average) || max <= min) {
    return null;
  }

  const position = Math.min(1, Math.max(0, (average - min) / (max - min)));

  return (
    <View
      accessible
      accessibilityLabel={`${t('mandiVisual.low')} ${formatQuintal(min)}, ${t(
        'mandiVisual.average',
      )} ${formatQuintal(average)}, ${t('mandiVisual.high')} ${formatQuintal(
        max,
      )}`}
      style={styles.meter}
    >
      <View style={styles.meterArea}>
        <LinearGradient
          colors={['#EF4444', '#F59E0B', '#16A34A']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.meterBar}
        />
        <View style={[styles.meterKnob, { left: `${position * 100}%` }]} />
      </View>

      <View style={styles.meterEnds}>
        <View>
          <Text style={[styles.meterValue, styles.red]}>
            {formatQuintal(min)}
          </Text>
          <Text style={styles.meterLabel}>{t('mandiVisual.low')}</Text>
        </View>
        <View style={styles.alignEnd}>
          <Text style={[styles.meterValue, styles.green]}>
            {formatQuintal(max)}
          </Text>
          <Text style={styles.meterLabel}>{t('mandiVisual.high')}</Text>
        </View>
      </View>
    </View>
  );
}

/*
|--------------------------------------------------------------------------
| WEEK TREND
|--------------------------------------------------------------------------
| A line of the daily average price with a big up / down / steady sign.
| points: [{key, label, value, loading}]. Days with no sale show a dash.
*/

const PLOT_HEIGHT = 150;
const TOP = 28;
const BOTTOM = 14;

const TRENDS = {
  up: { icon: TrendingUp, color: '#15803D', bg: '#DCFCE7', key: 'priceUp' },
  down: {
    icon: TrendingDown,
    color: '#B91C1C',
    bg: '#FEE2E2',
    key: 'priceDown',
  },
  steady: { icon: Minus, color: '#B45309', bg: '#FEF3C7', key: 'priceSteady' },
};

function TrendBadge({ points }) {
  const { t } = useTranslation();

  // a verdict from half-loaded days could point the wrong way
  if (points.some(point => point.loading)) return null;

  const trend = priceTrend(points);

  if (!trend) {
    return <Text style={styles.noTrend}>{t('mandiVisual.fewDays')}</Text>;
  }

  const meta = TRENDS[trend.direction];
  const Icon = meta.icon;

  return (
    <View style={[styles.badge, { backgroundColor: meta.bg }]}>
      <View style={[styles.badgeIcon, { backgroundColor: meta.color }]}>
        <Icon size={28} color="#FFFFFF" strokeWidth={3} />
      </View>
      <View style={styles.flex}>
        <Text style={[styles.badgeTitle, { color: meta.color }]}>
          {t(`mandiVisual.${meta.key}`)}
        </Text>
        <Text style={styles.badgeNote}>
          {trend.change === 0
            ? ''
            : `${trend.change > 0 ? '+' : '−'}${formatQuintal(
                Math.abs(trend.change),
              )} · `}
          {trend.from} → {trend.to}
        </Text>
      </View>
    </View>
  );
}

export function WeekTrend({ points }) {
  const [width, setWidth] = useState(0);
  const known = points.filter(point => isPrice(point.value));
  const values = known.map(point => point.value);
  const max = Math.max(...values, 1);
  const min = Math.min(...values, max);
  const span = max - min || max * 0.1;
  const step = width / Math.max(points.length, 1);
  const x = index => step * index + step / 2;
  const y = value =>
    max === min
      ? PLOT_HEIGHT / 2
      : TOP + (1 - (value - min) / span) * (PLOT_HEIGHT - TOP - BOTTOM);

  const dots = points
    .map((point, index) =>
      isPrice(point.value)
        ? { ...point, x: x(index), y: y(point.value), index }
        : null,
    )
    .filter(Boolean);
  const line = dots
    .map((dot, i) => `${i ? 'L' : 'M'}${dot.x},${dot.y}`)
    .join(' ');
  const area =
    dots.length > 1
      ? `${line} L${dots[dots.length - 1].x},${PLOT_HEIGHT} L${
          dots[0].x
        },${PLOT_HEIGHT} Z`
      : '';
  const lastIndex = dots.length ? dots[dots.length - 1].index : -1;

  return (
    <View>
      <TrendBadge points={points} />

      <View
        style={styles.plot}
        onLayout={event => setWidth(event.nativeEvent.layout.width)}
      >
        {width > 0 && (
          <>
            <Svg width={width} height={PLOT_HEIGHT}>
              <Defs>
                <SvgGradient id="weekFill" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={C.green} stopOpacity="0.32" />
                  <Stop offset="1" stopColor={C.green} stopOpacity="0.02" />
                </SvgGradient>
              </Defs>
              {!!area && <Path d={area} fill="url(#weekFill)" />}
              {dots.length > 1 && (
                <Path
                  d={line}
                  stroke={C.green}
                  strokeWidth={3.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              )}
              {dots.map(dot => (
                <Circle
                  key={dot.key}
                  cx={dot.x}
                  cy={dot.y}
                  r={dot.index === lastIndex ? 7 : 5}
                  fill={dot.index === lastIndex ? C.green : '#FFFFFF'}
                  stroke={dot.index === lastIndex ? '#FFFFFF' : C.green}
                  strokeWidth={3}
                />
              ))}
            </Svg>

            {dots.map(dot => (
              <Text
                key={dot.key}
                numberOfLines={1}
                adjustsFontSizeToFit
                maxFontSizeMultiplier={1.1}
                style={[
                  styles.dotValue,
                  { left: dot.x - step / 2, width: step, top: dot.y - 24 },
                  dot.index === lastIndex && styles.green,
                ]}
              >
                {Math.round(dot.value)}
              </Text>
            ))}
          </>
        )}
      </View>

      <View style={styles.days}>
        {points.map(point => (
          <View key={point.key} style={styles.day}>
            {point.loading ? (
              <ActivityIndicator size="small" color={C.green} />
            ) : !isPrice(point.value) ? (
              <Text style={styles.closed}>–</Text>
            ) : null}
            <Text
              style={styles.dayLabel}
              numberOfLines={2}
              maxFontSizeMultiplier={1.1}
            >
              {point.label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/*
|--------------------------------------------------------------------------
| WHERE TO SELL
|--------------------------------------------------------------------------
| The three best markets stand on a podium, the next ones are bars.
| Markets in homeDistrict are marked as near the farmer.
*/

const PODIUM = [
  { height: 108, colors: ['#FFD45C', '#E8A20C'], text: '#4A2E00' },
  { height: 82, colors: ['#E3E9EF', '#AEBBC8'], text: '#1F2937' },
  { height: 62, colors: ['#F2C29B', '#C98354'], text: '#44210A' },
];

const isNear = (item, homeDistrict) =>
  !!homeDistrict &&
  String(item.district).toLowerCase() === homeDistrict.toLowerCase();

export function WhereToSellChart({ markets, homeDistrict }) {
  const { t } = useTranslation();
  const top = Math.max(...markets.map(item => item.modalPrice));
  const podium = markets.slice(0, 3);
  // second, first, third - the winner stands in the middle
  const order = [1, 0, 2].filter(index => podium[index]);

  return (
    <View>
      <View style={styles.podium}>
        {order.map(index => {
          const item = podium[index];
          const place = PODIUM[index];

          return (
            <View
              key={`${item.market}-${item.district}`}
              style={styles.podiumColumn}
            >
              {index === 0 && (
                <Crown size={24} color="#E8A20C" fill="#FFD45C" />
              )}
              <Text style={styles.podiumMarket} numberOfLines={2}>
                {item.market}
              </Text>
              {isNear(item, homeDistrict) && (
                <View style={styles.near}>
                  <MapPin size={9} color="#FFFFFF" strokeWidth={3} />
                  <Text style={styles.nearText}>
                    {t('mandiCharts.nearYou')}
                  </Text>
                </View>
              )}
              <Text
                style={[styles.podiumPrice, index === 0 && styles.green]}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {formatQuintal(item.modalPrice)}
              </Text>
              <LinearGradient
                colors={place.colors}
                style={[styles.podiumBlock, { height: place.height }]}
              >
                <Text style={[styles.podiumRank, { color: place.text }]}>
                  {index + 1}
                </Text>
              </LinearGradient>
            </View>
          );
        })}
      </View>

      {markets.slice(3).map((item, index) => (
        <View key={`${item.market}-${item.district}`} style={styles.barRow}>
          <Text style={styles.barRank}>{index + 4}</Text>
          <View style={styles.flex}>
            <View style={styles.barHead}>
              <Text style={styles.barMarket} numberOfLines={1}>
                {item.market}
              </Text>
              {isNear(item, homeDistrict) && (
                <MapPin size={12} color={C.blue} strokeWidth={3} />
              )}
              <Text style={styles.barPrice}>
                {formatQuintal(item.modalPrice)}
              </Text>
            </View>
            <View style={styles.track}>
              <LinearGradient
                colors={['#8BD6A6', '#22A455']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[
                  styles.bar,
                  { width: `${Math.max((item.modalPrice / top) * 100, 4)}%` },
                ]}
              />
            </View>
          </View>
        </View>
      ))}
    </View>
  );
}

/*
|--------------------------------------------------------------------------
| EARNINGS
|--------------------------------------------------------------------------
| "I have N quintals": money at the best market against the average one.
*/

const QUANTITIES = [1, 5, 10, 25, 50];

function MoneyBar({ label, amount, share, colors, strong }) {
  return (
    <View style={styles.moneyRow}>
      <View style={styles.moneyHead}>
        <Text style={styles.moneyLabel} numberOfLines={1}>
          {label}
        </Text>
        <Text style={[styles.moneyAmount, strong && styles.green]}>
          {formatQuintal(amount)}
        </Text>
      </View>
      <View style={styles.moneyTrack}>
        <LinearGradient
          colors={colors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.moneyFill, { width: `${share * 100}%` }]}
        />
      </View>
    </View>
  );
}

export function EarningsCalculator({ best, bestMarket, average }) {
  const { t } = useTranslation();
  const [quantity, setQuantity] = useState(10);

  if (!isPrice(best) || !isPrice(average) || best <= average) return null;

  return (
    <View>
      <Text style={styles.question}>{t('mandiVisual.howMuch')}</Text>
      <View style={styles.quantities}>
        {QUANTITIES.map(value => (
          <FilterPill
            key={value}
            label={`${value} ${t('mandiVisual.quintalShort')}`}
            selected={value === quantity}
            onPress={() => setQuantity(value)}
          />
        ))}
      </View>

      <MoneyBar
        label={bestMarket}
        amount={best * quantity}
        share={1}
        colors={['#4ADE80', '#15803D']}
        strong
      />
      <MoneyBar
        label={t('mandiVisual.averageMandi')}
        amount={average * quantity}
        share={average / best}
        colors={['#CBD5E1', '#94A3B8']}
      />

      <LinearGradient colors={['#FFF3C4', '#FFE08A']} style={styles.extra}>
        <View style={styles.extraIcon}>
          <IndianRupee size={22} color="#FFFFFF" strokeWidth={3} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.extraAmount}>
            +{formatQuintal((best - average) * quantity)}
          </Text>
          <Text style={styles.extraNote}>{t('mandiVisual.moreMoney')}</Text>
        </View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  green: { color: '#15803D' },
  red: { color: '#B91C1C' },
  alignEnd: { alignItems: 'flex-end' },

  meter: { marginTop: 14 },
  meterArea: { height: 24, justifyContent: 'center', marginHorizontal: 11 },
  meterBar: { height: 12, borderRadius: 6, marginHorizontal: -11 },
  meterKnob: {
    position: 'absolute',
    width: 22,
    height: 22,
    marginLeft: -11,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    borderWidth: 5,
    borderColor: C.dark,
    elevation: 3,
  },
  meterEnds: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  meterValue: { fontSize: 16, fontWeight: '900' },
  meterLabel: { fontSize: 11, fontWeight: '800', color: C.muted },

  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 18,
  },
  badgeIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeTitle: { fontSize: 18, fontWeight: '900' },
  badgeNote: { marginTop: 2, fontSize: 12.5, fontWeight: '800', color: C.text },
  noTrend: { fontSize: 13, fontWeight: '700', color: C.muted },

  plot: { height: PLOT_HEIGHT, marginTop: 10 },
  dotValue: {
    position: 'absolute',
    fontSize: 11,
    fontWeight: '900',
    color: C.dark,
    textAlign: 'center',
  },
  days: { flexDirection: 'row', alignItems: 'flex-end', marginTop: 4 },
  day: { flex: 1, alignItems: 'center' },
  dayLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    color: C.muted,
    textAlign: 'center',
  },
  closed: { fontSize: 16, fontWeight: '900', color: '#9AA5A0' },

  podium: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  podiumColumn: { flex: 1, alignItems: 'center' },
  podiumMarket: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '900',
    color: C.dark,
    textAlign: 'center',
  },
  near: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: C.blue,
  },
  nearText: { fontSize: 8.5, fontWeight: '900', color: '#FFFFFF' },
  podiumPrice: {
    marginTop: 3,
    marginBottom: 6,
    fontSize: 15,
    fontWeight: '900',
    color: C.dark,
  },
  podiumBlock: {
    width: '100%',
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  podiumRank: { fontSize: 28, fontWeight: '900' },

  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
  },
  barRank: {
    width: 22,
    fontSize: 14,
    fontWeight: '900',
    color: C.muted,
    textAlign: 'center',
  },
  barHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  barMarket: { flex: 1, fontSize: 13, fontWeight: '900', color: C.dark },
  barPrice: { fontSize: 14, fontWeight: '900', color: C.dark },
  track: {
    height: 12,
    borderRadius: 6,
    backgroundColor: '#E8EEEA',
    marginTop: 5,
    overflow: 'hidden',
  },
  bar: { height: 12, borderRadius: 6 },

  question: { fontSize: 13.5, fontWeight: '900', color: C.dark },
  quantities: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 9 },
  moneyRow: { marginTop: 14 },
  moneyHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
  },
  moneyLabel: { flex: 1, fontSize: 12.5, fontWeight: '800', color: C.text },
  moneyAmount: { fontSize: 18, fontWeight: '900', color: C.dark },
  moneyTrack: {
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    marginTop: 5,
    overflow: 'hidden',
  },
  moneyFill: { height: 20, borderRadius: 10 },
  extra: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 14,
    padding: 12,
    borderRadius: 16,
  },
  extraIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#D97706',
    alignItems: 'center',
    justifyContent: 'center',
  },
  extraAmount: { fontSize: 22, fontWeight: '900', color: '#4A2E00' },
  extraNote: { fontSize: 11.5, fontWeight: '800', color: '#6B4A00' },
});
