/*
 * Small pieces shared by the agri shop screens.
 */
import React from 'react';
import {
  Image,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import {
  ArrowLeft,
  Check,
  ClipboardList,
  Package,
  ShoppingCart,
} from 'lucide-react-native';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';

import { MARKET_COLORS as C, MARKET_SHADOW } from '../market/theme';
import { AGRI_ROUTES } from '../../constants/agriRoutes';

export const SHOP_GRADIENT = ['#07431F', '#0D6A33', '#149247'];

export function ProductImage({ uri, style, iconSize = 30, resizeMode = 'contain' }) {
  if (!uri) {
    return (
      <View style={[styles.placeholder, style]}>
        <Package size={iconSize} color="#9DB5A6" strokeWidth={1.8} />
      </View>
    );
  }

  return <Image source={{ uri }} style={style} resizeMode={resizeMode} />;
}

function IconButton({ onPress, label, children, badge }) {
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      style={styles.iconButton}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      {children}
      {badge > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge > 99 ? '99+' : badge}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

/*
 * Green header with back, title and optional orders / cart buttons.
 * `children` renders under the title row, on the gradient.
 */
export function ShopHeader({
  navigation,
  title,
  subtitle,
  showCart,
  showOrders,
  labels = {},
  children,
}) {
  const insets = useSafeAreaInsets();
  const count = useSelector(state => state.agriCart.cart.totalItems);

  const back = () =>
    navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Bazaar');

  return (
    <LinearGradient
      colors={SHOP_GRADIENT}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.header, { paddingTop: insets.top + 8 }]}
    >
      <StatusBar barStyle="light-content" backgroundColor={SHOP_GRADIENT[0]} />
      <View style={styles.headerRow}>
        <IconButton onPress={back} label={labels.back}>
          <ArrowLeft size={21} color={C.white} strokeWidth={2.4} />
        </IconButton>
        <View style={styles.titleBox}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          {!!subtitle && (
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          )}
        </View>
        {showOrders && (
          <IconButton
            label={labels.orders}
            onPress={() => navigation.navigate(AGRI_ROUTES.ORDERS)}
          >
            <ClipboardList size={20} color={C.white} strokeWidth={2.3} />
          </IconButton>
        )}
        {showCart && (
          <IconButton
            label={labels.cart}
            badge={count}
            onPress={() => navigation.navigate(AGRI_ROUTES.CART)}
          >
            <ShoppingCart size={20} color={C.white} strokeWidth={2.3} />
          </IconButton>
        )}
      </View>
      {children}
    </LinearGradient>
  );
}

/* Cart -> delivery details -> order placed. `current` counts from 0. */
export function CheckoutSteps({ current }) {
  const { t } = useTranslation();
  const steps = [
    t('agriShop.stepCart'),
    t('agriShop.stepAddress'),
    t('agriShop.stepDone'),
  ];

  return (
    <View style={styles.steps}>
      {steps.map((label, index) => {
        const done = index < current;
        const active = index === current;

        return (
          <React.Fragment key={label}>
            {index > 0 && (
              <View style={[styles.stepLine, index <= current && styles.stepLineDone]} />
            )}
            <View style={styles.step}>
              <View style={[styles.stepDot, (done || active) && styles.stepDotOn]}>
                {done ? (
                  <Check size={12} color={C.white} strokeWidth={3.5} />
                ) : (
                  <Text style={[styles.stepNumber, active && styles.stepNumberOn]}>
                    {index + 1}
                  </Text>
                )}
              </View>
              <Text style={[styles.stepLabel, (done || active) && styles.stepLabelOn]}>
                {label}
              </Text>
            </View>
          </React.Fragment>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  placeholder: {
    backgroundColor: '#F1F6F3',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  header: {
    paddingHorizontal: 14,
    paddingBottom: 14,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: C.glass,
    borderWidth: 1,
    borderColor: C.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -5,
    right: -5,
    minWidth: 19,
    height: 19,
    borderRadius: 10,
    paddingHorizontal: 4,
    backgroundColor: C.orange,
    borderWidth: 1.5,
    borderColor: C.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: C.white, fontSize: 9.5, fontWeight: '900' },
  titleBox: { flex: 1, marginLeft: 4 },
  title: { fontSize: 19, fontWeight: '900', color: C.white },
  subtitle: {
    fontSize: 11.5,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.78)',
    marginTop: 1,
  },
  steps: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 18,
    backgroundColor: C.white,
    ...MARKET_SHADOW,
  },
  step: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stepDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#E9EEEB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotOn: { backgroundColor: C.green },
  stepNumber: { fontSize: 11, fontWeight: '900', color: C.muted },
  stepNumberOn: { color: C.white },
  stepLabel: { fontSize: 11.5, fontWeight: '800', color: C.muted },
  stepLabelOn: { color: C.dark },
  stepLine: { flex: 1, height: 2, marginHorizontal: 8, backgroundColor: '#E9EEEB' },
  stepLineDone: { backgroundColor: C.green },
});
