import React, { useCallback } from 'react';
import { Image, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { ShoppingCart, Trash2 } from 'lucide-react-native';

import {
  fetchDairyCart,
  removeFromDairyCart,
  setDairyCartQuantity,
} from '../../redux/slices/dairySlice';
import { DAIRY_ROUTES } from '../../constants/dairyRoutes';
import { lowestOrder, nextQuantity } from '../../utils/dairyData';
import { dairyErrorText, formatDairyPrice, formatDairyQuantity } from '../../utils/dairyFormat';
import { formatRupees } from '../../utils/marketFormat';
import { Card, QuantityControl } from '../../components/dairy/DairyBits';
import { productImage } from '../../components/dairy/images';
import MarketHeader from '../../components/market/MarketHeader';
import { EmptyState, LoadingState, MarketButton } from '../../components/market/MarketBits';
import { MARKET_COLORS as C } from '../../components/market/theme';
import FeedbackModal, { useFeedbackModal } from '../../components/common/FeedbackModal';

export default function DairyCartScreen({ navigation }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();
  const feedback = useFeedbackModal();
  const { cart, cartLoading, cartError, cartBusy } = useSelector(state => state.dairy);

  useFocusEffect(
    useCallback(() => {
      dispatch(fetchDairyCart());
    }, [dispatch]),
  );

  const change = async action => {
    try {
      await dispatch(action).unwrap();
    } catch (failure) {
      feedback.error(t('dairy.cart.updateFailed'), dairyErrorText(failure));
      dispatch(fetchDairyCart());
    }
  };

  const hasProblem = cart.sellers.some(group => group.items.some(item => item.problem));

  const renderLine = ({ product, quantity, total, problem }) => {
    // a line over the stock can be brought down in one tap
    const fixable = ['not_enough', 'below_minimum'].includes(problem);
    const editable = !problem || fixable;

    return (
      <View key={product._id} style={styles.line}>
        <Image source={productImage(product.category, product.images?.[0])} style={styles.image} />
        <View style={styles.flex}>
          <View style={styles.row}>
            <TouchableOpacity
              style={styles.flex}
              onPress={() => navigation.navigate(DAIRY_ROUTES.PRODUCT, { productId: product._id })}
            >
              <Text style={styles.name} numberOfLines={2}>{product.name}</Text>
              <Text style={styles.meta}>{formatDairyPrice(product)}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityLabel={t('common.delete')}
              hitSlop={10}
              onPress={() => change(removeFromDairyCart(product._id))}
            >
              <Trash2 size={18} color={C.red} />
            </TouchableOpacity>
          </View>

          {editable && (
            <QuantityControl
              quantity={quantity}
              unit={product.unit}
              packSize={product.packSize}
              busy={cartBusy === product._id}
              minDisabled={quantity <= lowestOrder(product)}
              maxDisabled={quantity >= product.stock}
              onMinus={() =>
                change(setDairyCartQuantity({
                  productId: product._id,
                  quantity: nextQuantity(quantity, -1, product),
                }))
              }
              onPlus={() =>
                change(setDairyCartQuantity({
                  productId: product._id,
                  quantity: nextQuantity(quantity, 1, product),
                }))
              }
            />
          )}

          {problem ? (
            <Text style={styles.problem}>
              {t(`dairy.cart.problems.${problem}`, {
                stock: formatDairyQuantity(product.stock, product.unit),
                min: formatDairyQuantity(product.minOrder, product.unit),
              })}
            </Text>
          ) : (
            <Text style={styles.total}>{formatRupees(total)}</Text>
          )}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <MarketHeader title={t('dairy.cart.title')} onBack={() => navigation.goBack()} />

      {!cart.itemCount ? (
        cartLoading ? (
          <LoadingState />
        ) : cartError ? (
          <EmptyState
            title={t('dairy.loadFailed')}
            message={dairyErrorText(cartError)}
            actionLabel={t('dairy.tryAgain')}
            onAction={() => dispatch(fetchDairyCart())}
          />
        ) : (
          <EmptyState
            icon={<ShoppingCart size={30} color={C.green} />}
            title={t('dairy.cart.emptyTitle')}
            message={t('dairy.cart.emptyText')}
            actionLabel={t('dairy.cart.browse')}
            onAction={() => navigation.navigate(DAIRY_ROUTES.HOME)}
          />
        )
      ) : (
        <>
          <ScrollView
            contentContainerStyle={styles.content}
            refreshControl={
              <RefreshControl
                refreshing={cartLoading}
                onRefresh={() => dispatch(fetchDairyCart())}
                colors={[C.green]}
              />
            }
          >
            {cart.sellers.map(group => (
              <Card key={group.seller._id}>
                <Text style={styles.shop}>{group.seller.businessName}</Text>
                {group.items.map(renderLine)}
                {group.seller.minOrderAmount > group.subtotal && (
                  <Text style={styles.problem}>
                    {t('dairy.errors.min_amount', {
                      shop: group.seller.businessName,
                      amount: group.seller.minOrderAmount,
                    })}
                  </Text>
                )}
              </Card>
            ))}
            {cart.sellers.length > 1 && <Text style={styles.meta}>{t('dairy.cart.separateOrders')}</Text>}
          </ScrollView>

          <View style={[styles.bottom, { paddingBottom: Math.max(insets.bottom, 14) }]}>
            <View style={styles.row}>
              <Text style={styles.name}>{t('dairy.subtotal')}</Text>
              <Text style={styles.grand}>{formatRupees(cart.subtotal)}</Text>
            </View>
            {hasProblem && <Text style={styles.problem}>{t('dairy.cart.fixFirst')}</Text>}
            <MarketButton
              label={t('dairy.cart.checkout')}
              disabled={
                hasProblem ||
                !!cartBusy ||
                cart.sellers.some(group => group.seller.minOrderAmount > group.subtotal)
              }
              onPress={() => navigation.navigate(DAIRY_ROUTES.CHECKOUT)}
            />
          </View>
        </>
      )}
      <FeedbackModal {...feedback.modalProps} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  flex: { flex: 1 },
  content: { padding: 16, paddingBottom: 30 },
  shop: { fontSize: 14.5, fontWeight: '900', color: C.dark },
  line: { flexDirection: 'row', gap: 12, marginTop: 14 },
  image: { width: 72, height: 72, borderRadius: 14 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 },
  name: { fontSize: 13.5, fontWeight: '900', color: C.dark },
  meta: { fontSize: 11.5, color: C.muted, fontWeight: '600', marginTop: 4 },
  total: { fontSize: 14, fontWeight: '900', color: C.green, marginTop: 6, textAlign: 'right' },
  problem: { fontSize: 12, fontWeight: '800', color: C.red, marginTop: 6, marginBottom: 4 },
  bottom: { backgroundColor: C.white, paddingHorizontal: 16, paddingTop: 12, elevation: 10 },
  grand: { fontSize: 19, fontWeight: '900', color: C.green },
});
