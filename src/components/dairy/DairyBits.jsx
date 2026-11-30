import React, { memo } from 'react';
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { ArrowLeft, MapPin, Minus, Plus, ShoppingCart, Star, Truck } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { MARKET_COLORS as C, MARKET_SHADOW } from '../market/theme';
import { GlassButton, TopInset } from '../market/MarketHero';
import FieldBanner, { markRequired } from '../common/FieldBanner';
import ChoiceChip from '../common/ChoiceChip';
import { DAIRY_HERO, productImage } from './images';
import {
  formatDairyQuantity,
  shopPlace,
  unitLabel,
} from '../../utils/dairyFormat';
import { formatAmount } from '../../utils/marketFormat';

export const HERO_TINT = '#0A3D20';

/*
 * The dairy banner across the top, shown whole (it is wide), with the
 * title on the green panel below it.
 */
export function DairyHero({ title, subtitle, onBack, right, children }) {
  return (
    <View style={styles.hero}>
      <View>
        <Image source={DAIRY_HERO} style={styles.heroImage} resizeMode="cover" />
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(0,0,0,0.35)', 'rgba(0,0,0,0)', `${HERO_TINT}00`, HERO_TINT]}
          locations={[0, 0.35, 0.7, 1]}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.heroButtons}>
          <GlassButton style={styles.darkGlass} onPress={onBack}>
            <ArrowLeft size={20} color={C.white} />
          </GlassButton>
          <View style={styles.heroRight}>{right}</View>
        </View>
      </View>
      <View style={styles.heroText}>
        <Text style={styles.heroTitle}>{title}</Text>
        {!!subtitle && <Text style={styles.heroSubtitle}>{subtitle}</Text>}
        {children}
      </View>
    </View>
  );
}

export { TopInset };

export function CartButton({ count, onPress }) {
  return (
    <GlassButton style={styles.darkGlass} onPress={onPress} badge={count}>
      <ShoppingCart size={19} color={C.white} />
    </GlassButton>
  );
}

export function Rating({ seller }) {
  const { t } = useTranslation();

  return (
    <View style={styles.inline}>
      <Star size={12} color={C.gold} fill={C.gold} />
      <Text style={styles.meta}>
        {seller?.totalReviews
          ? `${seller.rating} (${seller.totalReviews})`
          : t('dairy.newSeller')}
      </Text>
    </View>
  );
}

/* two-column card for a product on sale */
function ProductCardBase({ product, width, onPress }) {
  const { t } = useTranslation();
  const out = product.stock <= 0;

  return (
    <TouchableOpacity
      accessibilityRole="button"
      activeOpacity={0.9}
      style={[styles.card, { width }]}
      onPress={onPress}
    >
      <View>
        <Image source={productImage(product.category, product.images?.[0])} style={styles.cardImage} />
        {out && (
          <View style={styles.outOverlay}>
            <Text style={styles.outText}>{t('dairy.outOfStock')}</Text>
          </View>
        )}
        {product.seller?.deliveryAvailable && (
          <View style={styles.deliveryBadge}>
            <Truck size={12} color={C.blue} />
          </View>
        )}
      </View>
      <View style={styles.cardBody}>
        <Text style={styles.cardTitle} numberOfLines={2}>
          {product.name}
        </Text>
        <Text style={styles.price} numberOfLines={1}>
          ₹{formatAmount(product.price)}
          <Text style={styles.priceUnit}> /{unitLabel(product.unit, product.packSize)}</Text>
        </Text>
        <Text style={styles.stock} numberOfLines={1}>
          {out
            ? t('dairy.outOfStock')
            : t('dairy.left', {
                quantity: formatDairyQuantity(product.stock, product.unit),
              })}
        </Text>
        <Text style={styles.shop} numberOfLines={1}>
          {product.seller?.businessName}
        </Text>
        <View style={styles.inline}>
          <MapPin size={11} color={C.muted} />
          <Text style={styles.meta} numberOfLines={1}>
            {shopPlace(product.seller)}
          </Text>
        </View>
        <Rating seller={product.seller} />
      </View>
    </TouchableOpacity>
  );
}

export const ProductCard = memo(ProductCardBase);

export function QuantityControl({ quantity, unit, packSize, onMinus, onPlus, minDisabled, maxDisabled, busy }) {
  const { t } = useTranslation();
  return (
    <View style={styles.stepper}>
      <TouchableOpacity
        accessibilityLabel={t('dairy.less')}
        disabled={minDisabled || busy}
        style={[styles.stepButton, (minDisabled || busy) && styles.disabled]}
        onPress={onMinus}
      >
        <Minus size={18} color={C.green} />
      </TouchableOpacity>
      <View style={styles.stepValue}>
        {busy ? (
          <ActivityIndicator color={C.green} />
        ) : (
          <Text style={styles.stepText} numberOfLines={1} adjustsFontSizeToFit>
            {formatDairyQuantity(quantity, unit, packSize)}
          </Text>
        )}
      </View>
      <TouchableOpacity
        accessibilityLabel={t('dairy.more')}
        disabled={maxDisabled || busy}
        style={[styles.stepButton, (maxDisabled || busy) && styles.disabled]}
        onPress={onPlus}
      >
        <Plus size={18} color={C.green} />
      </TouchableOpacity>
    </View>
  );
}

/* FORM PIECES */

export function Card({ children, style }) {
  return <View style={[styles.formCard, style]}>{children}</View>;
}

export function Input({ label, hint, style, multiline, ...props }) {
  return (
    <View style={styles.flexShrink}>
      {!!label && <Text style={styles.label}>{markRequired(label)}</Text>}
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={C.placeholder}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        style={[styles.input, multiline && styles.textArea, style]}
        {...props}
      />
      {!!hint && <Text style={styles.hint}>{hint}</Text>}
    </View>
  );
}

/* options: [{key, label}]; multiple -> value is an array */
export function Choices({ label, options, value, onChange, multiple = false }) {
  const isOn = key => (multiple ? value.includes(key) : value === key);
  const press = key => {
    if (!multiple) return onChange(key);
    return onChange(isOn(key) ? value.filter(item => item !== key) : [...value, key]);
  };

  return (
    <View>
      {!!label && <FieldBanner label={label} kind={multiple ? 'multi' : 'single'} accent={C.green} />}
      <View style={styles.chips}>
        {options.map(option => (
          <ChoiceChip
            key={option.key}
            accent={C.green}
            label={option.label}
            selected={isOn(option.key)}
            onPress={() => press(option.key)}
          />
        ))}
      </View>
    </View>
  );
}

export function SwitchRow({ label, description, value, onValueChange, disabled }) {
  return (
    <View style={[styles.switchRow, value && styles.switchRowOn]}>
      <View style={styles.flex}>
        <Text style={styles.switchLabel}>{label}</Text>
        {!!description && <Text style={styles.hint}>{description}</Text>}
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        disabled={disabled}
        onValueChange={onValueChange}
        trackColor={{ false: '#D0D5D2', true: '#9ED8B4' }}
        thumbColor={value ? C.green : '#F4F4F4'}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  flexShrink: { flexShrink: 1 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  meta: { flexShrink: 1, fontSize: 10.5, color: C.muted, fontWeight: '600' },

  hero: {
    backgroundColor: HERO_TINT,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    overflow: 'hidden',
  },
  heroImage: { width: '100%', height: undefined, aspectRatio: 2043 / 770 },
  heroButtons: {
    position: 'absolute',
    top: 10,
    left: 14,
    right: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  heroRight: { flexDirection: 'row', gap: 10 },
  darkGlass: { backgroundColor: 'rgba(0,0,0,0.42)' },
  heroText: { paddingHorizontal: 18, paddingBottom: 20, paddingTop: 4 },
  heroTitle: { color: C.white, fontSize: 23, fontWeight: '900', letterSpacing: -0.5 },
  heroSubtitle: {
    marginTop: 4,
    color: 'rgba(255,255,255,0.85)',
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: '600',
  },

  card: {
    backgroundColor: C.white,
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 14,
    ...MARKET_SHADOW,
  },
  cardImage: { width: '100%', height: 128, backgroundColor: '#F2F5F3' },
  outOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15,23,42,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  outText: { color: C.white, fontWeight: '900', fontSize: 13 },
  deliveryBadge: {
    position: 'absolute',
    right: 8,
    top: 8,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.95)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: { padding: 10 },
  cardTitle: { fontSize: 13, fontWeight: '900', color: C.dark, minHeight: 34, lineHeight: 17 },
  price: { fontSize: 16, fontWeight: '900', color: C.green, marginTop: 4 },
  priceUnit: { fontSize: 10.5, fontWeight: '700', color: C.muted },
  stock: { fontSize: 10.5, fontWeight: '800', color: C.text, marginTop: 2 },
  shop: { fontSize: 11.5, fontWeight: '800', color: C.dark, marginTop: 6 },

  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 14,
    backgroundColor: C.input,
    padding: 4,
  },
  stepButton: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: C.lightGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { opacity: 0.35 },
  stepValue: { flex: 1, alignItems: 'center', paddingHorizontal: 6 },
  stepText: { fontSize: 15, fontWeight: '900', color: C.dark },

  formCard: {
    backgroundColor: C.white,
    borderRadius: 20,
    padding: 16,
    marginTop: 12,
    ...MARKET_SHADOW,
  },
  label: { fontSize: 12, fontWeight: '800', color: C.dark, marginTop: 12, marginBottom: 7 },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    paddingHorizontal: 13,
    fontSize: 13.5,
    color: C.dark,
    backgroundColor: C.input,
  },
  textArea: { height: 90, paddingTop: 12 },
  hint: { fontSize: 11, color: C.muted, lineHeight: 16, marginTop: 5, fontWeight: '500' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 12,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1.2,
    borderColor: `${C.green}2E`,
    backgroundColor: `${C.green}0A`,
  },
  switchRowOn: { borderColor: C.green, backgroundColor: C.lightGreen },
  switchLabel: { fontSize: 13, fontWeight: '800', color: C.dark },
});
