import React from 'react';
import {
  ActivityIndicator,
  Dimensions,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Plus, Star } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { ProductImage } from './agriUi';
import { MARKET_COLORS as C, MARKET_SHADOW } from '../market/theme';
import { formatRupees } from '../../utils/marketFormat';

const { width } = Dimensions.get('window');
export const SIDE_PADDING = 14;
export const CARD_GAP = 12;
export const CARD_WIDTH = (width - SIDE_PADDING * 2 - CARD_GAP) / 2;

export default function ProductCard({ product, onPress, onAdd, busy, compact }) {
  const { t } = useTranslation();
  const variant = product.variants.find(v => v._id === product.defaultVariantId);

  return (
    <TouchableOpacity
      activeOpacity={0.92}
      onPress={onPress}
      style={[styles.card, compact && styles.compact]}
    >
      <View style={[styles.imageBox, compact && styles.imageBoxCompact]}>
        <ProductImage
          uri={product.images?.[0]}
          style={[styles.image, !product.inStock && styles.faded]}
          iconSize={38}
        />

        {product.discount > 0 && (
          <View style={styles.discountBadge}>
            <Text style={styles.discountText}>
              {t('agriShop.percentOff', { percent: product.discount })}
            </Text>
          </View>
        )}

        {product.totalReviews > 0 && (
          <View style={styles.rating}>
            <Star size={10} color={C.gold} fill={C.gold} />
            <Text style={styles.ratingText}>{product.rating}</Text>
            <Text style={styles.reviews}>({product.totalReviews})</Text>
          </View>
        )}

        {!product.inStock && (
          <View style={styles.soldOutBand}>
            <Text style={styles.soldOutText}>{t('agriShop.outOfStock')}</Text>
          </View>
        )}
      </View>

      <View style={styles.body}>
        <Text style={styles.brand} numberOfLines={1}>
          {product.brand || ' '}
        </Text>
        <Text style={styles.name} numberOfLines={2}>
          {product.name}
        </Text>
        {!!variant?.label && (
          <View style={styles.pack}>
            <Text style={styles.packText} numberOfLines={1}>
              {variant.label}
            </Text>
          </View>
        )}

        <View style={styles.footer}>
          <View style={styles.prices}>
            <Text style={styles.price} numberOfLines={1}>
              {formatRupees(product.price)}
            </Text>
            <Text style={styles.mrp} numberOfLines={1}>
              {product.mrp > product.price ? formatRupees(product.mrp) : ' '}
            </Text>
          </View>

          {!compact && product.inStock && (
            <TouchableOpacity
              activeOpacity={0.8}
              disabled={busy}
              onPress={onAdd}
              hitSlop={6}
              style={styles.addButton}
              accessibilityRole="button"
              accessibilityLabel={t('agriShop.addToCart')}
            >
              {busy ? (
                <ActivityIndicator size="small" color={C.white} />
              ) : (
                <Plus size={20} color={C.white} strokeWidth={3} />
              )}
            </TouchableOpacity>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    width: CARD_WIDTH,
    padding: 7,
    borderRadius: 20,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: '#EDF1EF',
    ...MARKET_SHADOW,
  },
  compact: { width: width * 0.41 },
  imageBox: {
    height: 138,
    borderRadius: 15,
    backgroundColor: '#F3F7F4',
    overflow: 'hidden',
  },
  imageBoxCompact: { height: 120 },
  image: { flex: 1, margin: 10, backgroundColor: 'transparent' },
  faded: { opacity: 0.45 },
  discountBadge: {
    position: 'absolute',
    left: 0,
    top: 0,
    borderBottomRightRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 4,
    backgroundColor: C.orange,
  },
  discountText: { color: C.white, fontSize: 10, fontWeight: '900' },
  rating: {
    position: 'absolute',
    left: 6,
    bottom: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 3,
    backgroundColor: 'rgba(255,255,255,0.95)',
  },
  ratingText: { fontSize: 10.5, fontWeight: '900', color: C.dark },
  reviews: { fontSize: 9.5, fontWeight: '700', color: C.muted },
  soldOutBand: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '40%',
    paddingVertical: 5,
    backgroundColor: 'rgba(21,28,43,0.78)',
  },
  soldOutText: {
    color: C.white,
    fontSize: 11,
    fontWeight: '900',
    textAlign: 'center',
  },
  body: { flexGrow: 1, paddingHorizontal: 5, paddingTop: 9, paddingBottom: 3 },
  brand: {
    fontSize: 9.5,
    fontWeight: '900',
    color: C.green,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  name: {
    marginTop: 3,
    fontSize: 13.5,
    lineHeight: 18,
    minHeight: 36,
    fontWeight: '800',
    color: C.dark,
  },
  pack: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    marginTop: 6,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  packText: { fontSize: 10.5, fontWeight: '800', color: C.text },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 'auto',
    paddingTop: 8,
  },
  prices: { flex: 1 },
  price: { fontSize: 17, fontWeight: '900', color: C.dark },
  mrp: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
    textDecorationLine: 'line-through',
  },
  addButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: C.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
