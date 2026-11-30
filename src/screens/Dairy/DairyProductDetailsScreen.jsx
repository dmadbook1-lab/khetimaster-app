import React, { useCallback, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { ChevronRight, Pencil, ShieldAlert, ShoppingCart, Store, Truck } from 'lucide-react-native';

import { getDairyProductApi } from '../../api/dairyApi';
import { addToDairyCart } from '../../redux/slices/dairySlice';
import { DAIRY_ROUTES } from '../../constants/dairyRoutes';
import { lowestOrder, nextQuantity } from '../../utils/dairyData';
import {
  categoryLabel,
  dairyErrorText,
  formatDairyPrice,
  formatDairyQuantity,
  milkTypeLabel,
  shopPlace,
} from '../../utils/dairyFormat';
import { formatRupees } from '../../utils/marketFormat';
import useDairyLoad from '../../components/dairy/useDairyLoad';
import { Card, QuantityControl, Rating } from '../../components/dairy/DairyBits';
import { productImage } from '../../components/dairy/images';
import MarketHeader, { HeaderIconButton } from '../../components/market/MarketHeader';
import { EmptyState, InfoRow, LoadingState, MarketButton } from '../../components/market/MarketBits';
import { MARKET_COLORS as C } from '../../components/market/theme';
import Toast, { useToast } from '../../components/common/Toast';
import FeedbackModal, { useFeedbackModal } from '../../components/common/FeedbackModal';

export default function DairyProductDetailsScreen({ navigation, route }) {
  const { t } = useTranslation();
  const { productId } = route.params;
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const feedback = useFeedbackModal();
  const { cart, cartBusy } = useSelector(state => state.dairy);

  const load = useCallback(() => getDairyProductApi(productId), [productId]);
  const { data, error, reload } = useDairyLoad(load);
  const [chosen, setChosen] = useState(null);

  const product = data?.product?._id === productId ? data.product : null;

  const header = (
    <MarketHeader
      title={product?.name || t('dairy.product.title')}
      onBack={() => navigation.goBack()}
      right={
        <HeaderIconButton badge={cart.itemCount} onPress={() => navigation.navigate(DAIRY_ROUTES.CART)}>
          <ShoppingCart size={20} color={C.dark} />
        </HeaderIconButton>
      }
    />
  );

  if (!product) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
        {header}
        {error ? (
          <EmptyState
            title={t('dairy.loadFailed')}
            message={dairyErrorText(error)}
            actionLabel={t('dairy.tryAgain')}
            onAction={reload}
          />
        ) : (
          <LoadingState />
        )}
      </SafeAreaView>
    );
  }

  const seller = product.seller;
  const available = product.stock > 0 && seller.isOpen;
  // stock may have dropped since the buyer chose
  const quantity = available
    ? Math.min(product.stock, Math.max(chosen ?? lowestOrder(product), lowestOrder(product)))
    : 0;

  const add = async () => {
    try {
      await dispatch(addToDairyCart({ productId, quantity })).unwrap();
      toast.show(t('dairy.product.added'));
    } catch (failure) {
      feedback.error(t('dairy.product.cannotAdd'), dairyErrorText(failure));
      reload();
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      {header}
      <ScrollView contentContainerStyle={styles.content}>
        <Image source={productImage(product.category, product.images[0])} style={styles.image} />
        {product.images.length > 1 && (
          <ScrollView horizontal contentContainerStyle={styles.thumbs}>
            {product.images.slice(1).map(uri => (
              <Image key={uri} source={{ uri }} style={styles.thumb} />
            ))}
          </ScrollView>
        )}
        {!product.images.length && <Text style={styles.note}>{t('dairy.product.sampleImage')}</Text>}

        <Card>
          <Text style={styles.name}>{product.name}</Text>
          <Text style={styles.price}>{formatDairyPrice(product)}</Text>
          <InfoRow label={t('dairy.fields.category')} value={categoryLabel(product.category)} />
          <InfoRow label={t('dairy.fields.milkType')} value={milkTypeLabel(product.milkType)} />
          <InfoRow label={t('dairy.fields.packSize')} value={product.packSize} />
          <InfoRow
            label={t('dairy.fields.available')}
            value={
              product.stock > 0
                ? formatDairyQuantity(product.stock, product.unit)
                : t('dairy.outOfStock')
            }
          />
          <InfoRow
            label={t('dairy.fields.minOrder')}
            value={formatDairyQuantity(product.minOrder, product.unit)}
          />
          <InfoRow
            label={t('dairy.fields.shelfLife')}
            value={
              product.shelfLifeDays
                ? t('dairy.days', { count: product.shelfLifeDays })
                : null
            }
          />
          {!!product.description && <Text style={styles.description}>{product.description}</Text>}
        </Card>

        <TouchableOpacity
          accessibilityRole="button"
          activeOpacity={0.88}
          onPress={() => navigation.navigate(DAIRY_ROUTES.SHOP, { sellerId: seller._id })}
        >
          <Card style={styles.shopRow}>
            <View style={styles.shopIcon}>
              <Store size={20} color={C.green} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.shopName}>{seller.businessName}</Text>
              <Text style={styles.note}>{shopPlace(seller)}</Text>
              <Rating seller={seller} />
            </View>
            <ChevronRight size={19} color={C.muted} />
          </Card>
        </TouchableOpacity>

        <Card style={styles.shopRow}>
          <Truck size={20} color={seller.deliveryAvailable ? C.blue : C.muted} />
          <Text style={[styles.description, styles.flex]}>
            {seller.deliveryAvailable
              ? seller.deliveryFee
                ? t('dairy.product.deliveryFee', { amount: formatRupees(seller.deliveryFee) })
                : t('dairy.product.freeDelivery')
              : t('dairy.product.pickupOnly')}
          </Text>
        </Card>

        <View style={styles.safety}>
          <ShieldAlert size={16} color="#725C19" />
          <Text style={styles.safetyText}>{t('dairy.product.safety')}</Text>
        </View>
      </ScrollView>

      <View style={[styles.bottom, { paddingBottom: Math.max(insets.bottom, 14) }]}>
        {data.isMine ? (
          <MarketButton
            label={t('dairy.product.edit')}
            icon={<Pencil size={17} color={C.white} />}
            onPress={() => navigation.navigate(DAIRY_ROUTES.PRODUCT_FORM, { product })}
          />
        ) : !available ? (
          <MarketButton
            label={seller.isOpen ? t('dairy.outOfStock') : t('dairy.shopClosed')}
            disabled
          />
        ) : (
          <>
            <QuantityControl
              quantity={quantity}
              unit={product.unit}
              packSize={product.packSize}
              minDisabled={quantity <= lowestOrder(product)}
              maxDisabled={quantity >= product.stock}
              onMinus={() => setChosen(nextQuantity(quantity, -1, product))}
              onPlus={() => setChosen(nextQuantity(quantity, 1, product))}
            />
            <MarketButton
              label={t('dairy.product.addToCart', {
                amount: formatRupees(product.price * quantity),
              })}
              icon={<ShoppingCart size={17} color={C.white} />}
              loading={cartBusy === productId}
              onPress={add}
            />
          </>
        )}
      </View>

      <Toast {...toast.toastProps} bottomOffset={150} />
      <FeedbackModal {...feedback.modalProps} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  flex: { flex: 1 },
  content: { padding: 16, paddingBottom: 30 },
  image: { width: '100%', height: undefined, aspectRatio: 1.25, borderRadius: 22, backgroundColor: C.white },
  thumbs: { gap: 8, paddingTop: 8 },
  thumb: { width: 76, height: 76, borderRadius: 12 },
  name: { fontSize: 19, fontWeight: '900', color: C.dark },
  price: { fontSize: 22, fontWeight: '900', color: C.green, marginTop: 4, marginBottom: 6 },
  description: { fontSize: 12.5, lineHeight: 19, color: C.text, fontWeight: '600', marginTop: 8 },
  note: { fontSize: 11, color: C.muted, fontWeight: '600', marginTop: 4 },
  shopRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  shopIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: C.lightGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shopName: { fontSize: 14.5, fontWeight: '900', color: C.dark },
  safety: {
    marginTop: 14,
    flexDirection: 'row',
    gap: 9,
    padding: 12,
    borderRadius: 14,
    backgroundColor: C.lightAmber,
  },
  safetyText: { flex: 1, color: '#725C19', fontSize: 11.5, lineHeight: 17, fontWeight: '600' },
  bottom: { backgroundColor: C.white, paddingHorizontal: 16, paddingTop: 12, gap: 10, ...{ elevation: 10 } },
});
