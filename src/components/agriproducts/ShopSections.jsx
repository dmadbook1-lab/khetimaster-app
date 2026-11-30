/*
 * Sections of the shop home page.
 */
import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {
  ArrowRight,
  Banknote,
  Bot,
  ChevronRight,
  Droplets,
  FlaskConical,
  LayoutGrid,
  Leaf,
  Package,
  PackageCheck,
  Shovel,
  ShoppingBag,
  SprayCan,
  Sprout,
  Truck,
  Wheat,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { MARKET_COLORS as C, MARKET_SHADOW, MARKET_SHADOW_STRONG } from '../market/theme';
import { CARD_GAP, CARD_WIDTH, SIDE_PADDING } from './ProductCard';
import { categoryLabel } from '../../utils/agriFormat';
import { formatRupees } from '../../utils/marketFormat';

// [icon, tile background, icon colour]
const CATEGORY_LOOKS = {
  all: [LayoutGrid, '#E4F4EA', '#0F7A39'],
  seeds: [Sprout, '#E7F6DC', '#4D8B16'],
  fertilizers: [FlaskConical, '#E4EEFF', '#2563EB'],
  pesticides: [SprayCan, '#FDEBE8', '#C2410C'],
  tools: [Shovel, '#FFF1D9', '#B45309'],
  irrigation: [Droplets, '#DDF3FA', '#0E7490'],
  organic: [Leaf, '#DCF5E8', '#047857'],
  animal_feed: [Wheat, '#FBF1D0', '#A16207'],
  other: [Package, '#EFEAFB', '#6D28D9'],
};

export function SectionTitle({ title, subtitle, actionLabel, onAction }) {
  return (
    <View style={styles.titleRow}>
      <View style={styles.flex}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {!!subtitle && <Text style={styles.sectionSubtitle}>{subtitle}</Text>}
      </View>
      {!!actionLabel && (
        <TouchableOpacity style={styles.action} onPress={onAction} hitSlop={8}>
          <Text style={styles.actionText}>{actionLabel}</Text>
          <ChevronRight size={15} color={C.green} strokeWidth={2.8} />
        </TouchableOpacity>
      )}
    </View>
  );
}

export function PerksStrip({ freeDeliveryThreshold }) {
  const { t } = useTranslation();
  const perks = [
    freeDeliveryThreshold > 0 && [
      Truck,
      t('agriShop.perkFreeDelivery'),
      t('agriShop.perkFreeDeliveryAbove', {
        amount: formatRupees(freeDeliveryThreshold),
      }),
    ],
    [Banknote, t('agriShop.cashOnDelivery'), t('agriShop.perkCodHint')],
    [PackageCheck, t('agriShop.perkTracking'), t('agriShop.perkTrackingHint')],
  ].filter(Boolean);

  return (
    <View style={styles.perks}>
      {perks.map(([Icon, title, hint], index) => (
        <View key={title} style={[styles.perk, index > 0 && styles.perkDivider]}>
          <View style={styles.perkIcon}>
            <Icon size={17} color={C.greenDark} strokeWidth={2.3} />
          </View>
          <Text style={styles.perkTitle} numberOfLines={2}>
            {title}
          </Text>
          <Text style={styles.perkHint} numberOfLines={2}>
            {hint}
          </Text>
        </View>
      ))}
    </View>
  );
}

export function CategoryTiles({ categories, selected, onSelect }) {
  const { t } = useTranslation();
  const tiles = [{ key: null }, ...categories];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.bleed}
      contentContainerStyle={styles.tileRow}
    >
      {tiles.map(({ key }) => {
        const [Icon, background, color] =
          CATEGORY_LOOKS[key || 'all'] || CATEGORY_LOOKS.other;
        const active = selected === key;

        return (
          <TouchableOpacity
            key={key || 'all'}
            activeOpacity={0.85}
            onPress={() => onSelect(key)}
            style={styles.tile}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
          >
            <View style={[styles.tileRing, active && { borderColor: color }]}>
              <View style={[styles.tileCircle, { backgroundColor: background }]}>
                <Icon size={26} color={color} strokeWidth={2.1} />
              </View>
            </View>
            <Text
              style={[styles.tileLabel, active && styles.tileLabelActive]}
              numberOfLines={2}
            >
              {key ? categoryLabel(key) : t('agriShop.all')}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

/* Sends farmers who don't know what to buy to the AI crop assistant */
export function AdvisorCard({ onPress }) {
  const { t } = useTranslation();

  return (
    <TouchableOpacity activeOpacity={0.92} onPress={onPress} style={styles.advisorWrap}>
      <LinearGradient
        colors={['#10261A', '#145232', '#1B7A45']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.advisor}
      >
        <View style={styles.advisorGlow} />
        <View style={styles.advisorIcon}>
          <Bot size={26} color="#0F5C31" strokeWidth={2.2} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.advisorTitle}>{t('agriShop.advisorTitle')}</Text>
          <Text style={styles.advisorText}>{t('agriShop.advisorText')}</Text>
        </View>
        <View style={styles.advisorArrow}>
          <ArrowRight size={17} color="#FFFFFF" strokeWidth={2.8} />
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );
}

/* Floating summary of the cart, shown while shopping */
export function CartBar({ count, total, bottom, onPress }) {
  const { t } = useTranslation();

  return (
    <TouchableOpacity
      activeOpacity={0.93}
      onPress={onPress}
      style={[styles.cartBarWrap, { bottom }]}
      accessibilityRole="button"
    >
      <LinearGradient
        colors={['#159447', '#0A5C2C']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.cartBar}
      >
        <View style={styles.cartIcon}>
          <ShoppingBag size={19} color={C.white} strokeWidth={2.4} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.cartCount}>{t('agriShop.itemCount', { count })}</Text>
          <Text style={styles.cartTotal}>{formatRupees(total)}</Text>
        </View>
        <Text style={styles.cartAction}>{t('agriShop.viewCart')}</Text>
        <ChevronRight size={18} color={C.white} strokeWidth={3} />
      </LinearGradient>
    </TouchableOpacity>
  );
}

export function ProductSkeletons() {
  return (
    <View style={styles.skeletonGrid}>
      {[0, 1, 2, 3].map(key => (
        <View key={key} style={styles.skeletonCard}>
          <View style={styles.skeletonImage} />
          <View style={[styles.skeletonLine, styles.skeletonShort]} />
          <View style={styles.skeletonLine} />
          <View style={[styles.skeletonLine, styles.skeletonShort]} />
          <View style={styles.skeletonButton} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bleed: { marginHorizontal: -SIDE_PADDING },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 22 },
  sectionTitle: { fontSize: 18.5, fontWeight: '900', color: C.dark, letterSpacing: -0.3 },
  sectionSubtitle: { marginTop: 2, fontSize: 11.5, fontWeight: '700', color: C.muted },
  action: { flexDirection: 'row', alignItems: 'center' },
  actionText: { fontSize: 12.5, fontWeight: '900', color: C.green },

  perks: {
    marginTop: 14,
    flexDirection: 'row',
    paddingVertical: 13,
    borderRadius: 18,
    backgroundColor: C.white,
    ...MARKET_SHADOW,
  },
  perk: { flex: 1, alignItems: 'center', paddingHorizontal: 6 },
  perkDivider: { borderLeftWidth: 1, borderColor: C.border },
  perkIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: C.lightGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  perkTitle: {
    marginTop: 7,
    fontSize: 11,
    fontWeight: '900',
    color: C.dark,
    textAlign: 'center',
  },
  perkHint: {
    marginTop: 1,
    fontSize: 9.5,
    fontWeight: '700',
    color: C.muted,
    textAlign: 'center',
  },

  tileRow: { paddingHorizontal: SIDE_PADDING - 4, paddingTop: 12, gap: 6 },
  tile: { width: 76, alignItems: 'center' },
  tileRing: {
    padding: 3,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  tileCircle: {
    width: 60,
    height: 60,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileLabel: {
    marginTop: 5,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '700',
    color: C.text,
    textAlign: 'center',
  },
  tileLabelActive: { fontWeight: '900', color: C.dark },

  advisorWrap: { marginTop: 20, borderRadius: 20, ...MARKET_SHADOW_STRONG },
  advisor: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 15,
    borderRadius: 20,
    overflow: 'hidden',
  },
  advisorGlow: {
    position: 'absolute',
    right: -30,
    top: -45,
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  advisorIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#E6F8EC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  advisorTitle: { fontSize: 14.5, fontWeight: '900', color: C.white },
  advisorText: {
    marginTop: 3,
    fontSize: 11.5,
    lineHeight: 16,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.82)',
  },
  advisorArrow: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: C.glass,
    alignItems: 'center',
    justifyContent: 'center',
  },

  cartBarWrap: {
    position: 'absolute',
    left: SIDE_PADDING,
    right: SIDE_PADDING,
    borderRadius: 18,
    ...MARKET_SHADOW_STRONG,
  },
  cartBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    paddingRight: 14,
    borderRadius: 18,
  },
  cartIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: C.glass,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartCount: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.82)' },
  cartTotal: { fontSize: 16, fontWeight: '900', color: C.white },
  cartAction: { fontSize: 13.5, fontWeight: '900', color: C.white },

  skeletonGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: CARD_GAP },
  skeletonCard: {
    width: CARD_WIDTH,
    padding: 8,
    borderRadius: 18,
    backgroundColor: C.white,
  },
  skeletonImage: { height: 128, borderRadius: 13, backgroundColor: '#EEF3F0' },
  skeletonLine: { height: 11, borderRadius: 6, marginTop: 10, backgroundColor: '#EEF3F0' },
  skeletonShort: { width: '60%' },
  skeletonButton: { height: 34, borderRadius: 11, marginTop: 12, backgroundColor: '#EEF3F0' },
});
