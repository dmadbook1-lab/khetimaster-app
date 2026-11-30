import React, { useCallback } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Info, ShoppingCart, Trash2, Truck } from 'lucide-react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';

import {
  CheckoutSteps,
  ProductImage,
  ShopHeader,
} from '../../components/agriproducts/agriUi';
import FreeDeliveryBar from '../../components/agriproducts/FreeDeliveryBar';
import BillCard from '../../components/agriproducts/BillCard';
import {
  EmptyState,
  LoadingState,
  MarketButton,
} from '../../components/market/MarketBits';
import {
  MARKET_COLORS as C,
  MARKET_SHADOW,
  MARKET_SHADOW_STRONG,
} from '../../components/market/theme';
import { QtyStepper } from '../../components/nursery/NurseryBits';
import FeedbackModal, {
  useFeedbackModal,
} from '../../components/common/FeedbackModal';
import {
  clearAgriCart,
  fetchAgriCart,
  removeAgriCartItem,
  updateAgriCartItem,
} from '../../redux/slices/agriCartSlice';
import { AGRI_ROUTES } from '../../constants/agriRoutes';
import { formatRupees } from '../../utils/marketFormat';

export default function CartScreen({ navigation }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();
  const feedback = useFeedbackModal();
  const { cart, loaded, loading, error, busyId } = useSelector(state => state.agriCart);

  const load = useCallback(() => dispatch(fetchAgriCart()), [dispatch]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const run = async action => {
    try {
      await dispatch(action).unwrap();
    } catch (message) {
      feedback.error(t('agriShop.couldNotUpdateCart'), String(message));
      load();
    }
  };

  const clearAll = () =>
    feedback.confirm({
      title: t('agriShop.emptyCartTitle'),
      message: t('agriShop.emptyCartMessage'),
      confirmLabel: t('agriShop.emptyCartConfirm'),
      destructive: true,
      onConfirm: () => run(clearAgriCart()),
    });

  const { items, unavailableItems } = cart;
  const isEmpty = !items.length && !unavailableItems.length;
  const adjusted = items.some(item => item.quantityAdjusted);

  return (
    <View style={styles.screen}>
      <ShopHeader
        navigation={navigation}
        title={t('agriShop.cart')}
        subtitle={cart.totalItems ? t('agriShop.itemCount', { count: cart.totalItems }) : ''}
        showOrders
        labels={{ orders: t('agriShop.myOrders'), back: t('common.back') }}
      />
      {!loaded ? (
        error ? (
          <EmptyState
            title={t('agriShop.couldNotLoad')}
            message={error}
            actionLabel={t('agriShop.tryAgain')}
            onAction={load}
          />
        ) : (
          <LoadingState />
        )
      ) : isEmpty ? (
        <EmptyState
          icon={<ShoppingCart size={30} color={C.green} />}
          title={t('agriShop.cartIsEmpty')}
          message={t('agriShop.cartIsEmptyMessage')}
          actionLabel={t('agriShop.browseProducts')}
          onAction={() => navigation.navigate(AGRI_ROUTES.HOME)}
        />
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl refreshing={loading} onRefresh={load} colors={[C.green]} tintColor={C.green} />
          }
        >
          <CheckoutSteps current={0} />
          <FreeDeliveryBar cart={cart} />

          {adjusted && (
            <View style={styles.notice}>
              <Info size={16} color={C.amber} />
              <Text style={styles.noticeText}>{t('agriShop.stockChanged')}</Text>
            </View>
          )}

          {items.map(item => (
            <View key={item._id} style={styles.card}>
              <TouchableOpacity
                onPress={() =>
                  navigation.navigate(AGRI_ROUTES.PRODUCT, { productId: item.productId })
                }
              >
                <View style={styles.imageBox}>
                  <ProductImage uri={item.image} style={styles.image} />
                </View>
              </TouchableOpacity>
              <View style={styles.flex}>
                <View style={styles.row}>
                  <Text style={[styles.name, styles.flex]} numberOfLines={2}>
                    {item.name}
                  </Text>
                  <TouchableOpacity
                    hitSlop={10}
                    disabled={Boolean(busyId)}
                    onPress={() => run(removeAgriCartItem(item._id))}
                    accessibilityLabel={t('agriShop.remove')}
                  >
                    <Trash2 size={17} color={C.muted} />
                  </TouchableOpacity>
                </View>
                <Text style={styles.meta} numberOfLines={1}>
                  {[item.brand, item.variantLabel].filter(Boolean).join(' · ')}
                </Text>
                <Text style={styles.meta} numberOfLines={1}>
                  {t('agriShop.soldBy', { name: item.seller.name })}
                </Text>
                <View style={[styles.row, styles.bottomRow]}>
                  <QtyStepper
                    value={item.quantity}
                    max={Math.min(item.stock, 100)}
                    busy={busyId === item._id}
                    onChange={quantity =>
                      run(updateAgriCartItem({ itemId: item._id, quantity }))
                    }
                  />
                  <Text style={styles.price}>{formatRupees(item.total)}</Text>
                </View>
              </View>
            </View>
          ))}

          {unavailableItems.map(item => (
            <View key={item._id} style={[styles.card, styles.unavailable]}>
              <View style={styles.flex}>
                <Text style={styles.name}>
                  {[item.name, item.variantLabel].filter(Boolean).join(' · ')}
                </Text>
                <Text style={styles.meta}>{t('agriShop.noLongerAvailable')}</Text>
              </View>
              <TouchableOpacity onPress={() => run(removeAgriCartItem(item._id))}>
                <Text style={styles.removeText}>{t('agriShop.remove')}</Text>
              </TouchableOpacity>
            </View>
          ))}

          {items.length > 0 && (
            <>
              <BillCard bill={cart} />
              {cart.shipments > 1 && (
                <View style={styles.shipments}>
                  <Truck size={15} color={C.muted} />
                  <Text style={styles.meta}>
                    {t('agriShop.separateDeliveries', { count: cart.shipments })}
                  </Text>
                </View>
              )}
            </>
          )}

          <TouchableOpacity style={styles.clear} onPress={clearAll}>
            <Text style={styles.removeText}>{t('agriShop.emptyCartConfirm')}</Text>
          </TouchableOpacity>
        </ScrollView>
      )}

      {items.length > 0 && (
        <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 10 }]}>
          <View>
            <Text style={styles.total}>{formatRupees(cart.total)}</Text>
            <Text style={styles.meta}>{t('agriShop.cashOnDelivery')}</Text>
          </View>
          <MarketButton
            label={t('agriShop.checkout')}
            disabled={Boolean(busyId)}
            onPress={() => navigation.navigate(AGRI_ROUTES.CHECKOUT)}
            style={styles.flex}
          />
        </View>
      )}
      <FeedbackModal {...feedback.modalProps} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  flex: { flex: 1 },
  content: { padding: 14, paddingBottom: 30, gap: 12 },
  notice: {
    flexDirection: 'row',
    gap: 10,
    padding: 12,
    borderRadius: 14,
    backgroundColor: C.lightAmber,
  },
  noticeText: { flex: 1, fontSize: 12.5, fontWeight: '700', color: C.amber },
  card: {
    flexDirection: 'row',
    gap: 12,
    padding: 12,
    borderRadius: 20,
    backgroundColor: C.white,
    ...MARKET_SHADOW,
  },
  unavailable: { opacity: 0.75, alignItems: 'center' },
  imageBox: { borderRadius: 15, padding: 6, backgroundColor: '#F3F7F4' },
  image: { width: 72, height: 88, borderRadius: 10, backgroundColor: 'transparent' },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  bottomRow: { justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  name: { fontSize: 14, fontWeight: '900', color: C.dark },
  meta: { marginTop: 2, fontSize: 11.5, fontWeight: '700', color: C.muted },
  price: { fontSize: 16, fontWeight: '900', color: C.dark },
  removeText: { fontSize: 12.5, fontWeight: '900', color: C.red },
  shipments: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 },
  clear: { alignSelf: 'center', padding: 10 },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    backgroundColor: C.white,
    ...MARKET_SHADOW_STRONG,
  },
  total: { fontSize: 20, fontWeight: '900', color: C.dark },
});
