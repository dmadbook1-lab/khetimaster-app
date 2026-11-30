import React, { useCallback, useState } from 'react';
import {
  Linking,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ban, Phone, Star } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { ProductImage, ShopHeader } from '../../components/agriproducts/agriUi';
import BillCard from '../../components/agriproducts/BillCard';
import OrderStatusPill from '../../components/agriproducts/OrderStatusPill';
import { EmptyState, LoadingState, MarketButton } from '../../components/market/MarketBits';
import { MARKET_COLORS as C, MARKET_SHADOW } from '../../components/market/theme';
import { OrderTracker } from '../../components/nursery/NurseryBits';
import FeedbackModal, {
  useFeedbackModal,
} from '../../components/common/FeedbackModal';
import {
  cancelAgriOrderApi,
  getAgriOrderApi,
  reviewAgriItemApi,
} from '../../api/agriApi';
import { agriError } from '../../redux/slices/agriCartSlice';
import { AGRI_ROUTES } from '../../constants/agriRoutes';
import { formatRupees } from '../../utils/marketFormat';
import { formatAddress } from '../../utils/nurseryFormat';
import { formatDate } from '../../utils/dateFormat';

function ReviewBox({ onSubmit }) {
  const { t } = useTranslation();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    await onSubmit({ rating, comment });
    setBusy(false);
  };

  return (
    <View style={styles.reviewBox}>
      <Text style={styles.meta}>{t('agriShop.rateProduct')}</Text>
      <View style={styles.stars}>
        {[1, 2, 3, 4, 5].map(value => (
          <TouchableOpacity
            key={value}
            hitSlop={6}
            onPress={() => setRating(value)}
            accessibilityLabel={`${value}`}
          >
            <Star size={26} color="#F5A524" fill={value <= rating ? '#F5A524' : 'transparent'} />
          </TouchableOpacity>
        ))}
      </View>
      {rating > 0 && (
        <>
          <TextInput
            value={comment}
            onChangeText={setComment}
            placeholder={t('agriShop.reviewPlaceholder')}
            placeholderTextColor={C.placeholder}
            style={styles.reviewInput}
            maxLength={500}
            multiline
          />
          <MarketButton label={t('agriShop.submitReview')} loading={busy} disabled={busy} onPress={submit} />
        </>
      )}
    </View>
  );
}

export default function OrderDetailsScreen({ navigation, route }) {
  const { t } = useTranslation();
  const feedback = useFeedbackModal();
  const orderId = route?.params?.orderId;
  const [state, setState] = useState({ order: null, error: null });

  const load = useCallback(async () => {
    try {
      const result = await getAgriOrderApi(orderId);
      setState({ order: result.data, error: null });
    } catch (error) {
      setState(s => ({ ...s, error: agriError(error, 'agriShop.couldNotLoad') }));
    }
  }, [orderId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const cancel = () =>
    feedback.confirm({
      title: t('agriShop.cancelTitle'),
      message: t('agriShop.cancelMessage'),
      confirmLabel: t('agriShop.cancelOrder'),
      destructive: true,
      onConfirm: async () => {
        try {
          const result = await cancelAgriOrderApi(orderId);
          setState({ order: result.data, error: null });
        } catch (error) {
          feedback.error(t('agriShop.couldNotCancel'), agriError(error));
          load();
        }
      },
    });

  const review = async (item, values) => {
    try {
      const result = await reviewAgriItemApi(orderId, item._id, values);
      setState({ order: result.data, error: null });
    } catch (error) {
      feedback.error(t('agriShop.couldNotReview'), agriError(error));
    }
  };

  const { order, error } = state;

  return (
    <View style={styles.screen}>
      <ShopHeader
        navigation={navigation}
        title={t('agriShop.orderDetails')}
        subtitle={order?.orderNumber}
        labels={{ back: t('common.back') }}
      />
      {!order ? (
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
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl refreshing={false} onRefresh={load} colors={[C.green]} tintColor={C.green} />
          }
        >
          <View style={styles.card}>
            <OrderStatusPill status={order.status} />
            <Text style={styles.meta}>
              {t('agriShop.placedOn', { date: formatDate(order.createdAt, { year: true }) })}
            </Text>
            {order.status === 'CANCELLED' ? (
              !!order.cancellationReason && (
                <Text style={styles.reason}>{order.cancellationReason}</Text>
              )
            ) : (
              <View style={styles.tracker}>
                <OrderTracker status={order.status} />
              </View>
            )}
          </View>

          <View style={styles.card}>
            <Text style={styles.heading}>
              {t('agriShop.soldBy', { name: order.partnerName })}
            </Text>
            {order.items.map(item => (
              <View key={item._id} style={styles.item}>
                <TouchableOpacity
                  style={styles.itemRow}
                  onPress={() =>
                    navigation.navigate(AGRI_ROUTES.PRODUCT, { productId: item.product })
                  }
                >
                  <ProductImage uri={item.image} style={styles.image} iconSize={20} />
                  <View style={styles.flex}>
                    <Text style={styles.name}>{item.name}</Text>
                    <Text style={styles.meta}>
                      {item.variantLabel} · {item.quantity} × {formatRupees(item.price)}
                    </Text>
                  </View>
                  <Text style={styles.name}>{formatRupees(item.total)}</Text>
                </TouchableOpacity>
                {item.canReview && <ReviewBox onSubmit={values => review(item, values)} />}
                {!!item.review?.rating && (
                  <Text style={styles.yourReview}>
                    {t('agriShop.yourRating', { rating: item.review.rating })}
                  </Text>
                )}
              </View>
            ))}
            {!!order.sellerPhone && (
              <MarketButton
                label={t('agriShop.callSeller')}
                variant="outline"
                icon={<Phone size={16} color={C.green} />}
                onPress={() => Linking.openURL(`tel:${order.sellerPhone}`)}
                style={styles.call}
              />
            )}
          </View>

          <BillCard bill={order} />

          <View style={styles.card}>
            <Text style={styles.heading}>{t('agriShop.deliveryAddress')}</Text>
            <Text style={styles.address}>
              {order.deliveryAddress.fullName} · {order.deliveryAddress.phoneNumber}
            </Text>
            <Text style={styles.address}>{formatAddress(order.deliveryAddress)}</Text>
          </View>

          {order.canCancel && (
            <MarketButton
              label={t('agriShop.cancelOrder')}
              variant="danger"
              icon={<Ban size={16} color={C.red} />}
              onPress={cancel}
            />
          )}
        </ScrollView>
      )}
      <FeedbackModal {...feedback.modalProps} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  flex: { flex: 1 },
  content: { padding: 14, gap: 12, paddingBottom: 40 },
  card: { padding: 14, borderRadius: 18, backgroundColor: C.white, ...MARKET_SHADOW },
  heading: { fontSize: 14, fontWeight: '900', color: C.dark, marginBottom: 6 },
  meta: { marginTop: 4, fontSize: 12, fontWeight: '700', color: C.muted },
  reason: { marginTop: 8, fontSize: 13, color: C.red },
  tracker: { marginTop: 16 },
  item: { paddingVertical: 10, borderTopWidth: 1, borderColor: C.border },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  image: { width: 52, height: 52, borderRadius: 10 },
  name: { fontSize: 13.5, fontWeight: '900', color: C.dark },
  reviewBox: { marginTop: 10, gap: 8 },
  stars: { flexDirection: 'row', gap: 8 },
  reviewInput: {
    minHeight: 60,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    padding: 10,
    textAlignVertical: 'top',
    color: C.dark,
    backgroundColor: C.input,
  },
  yourReview: { marginTop: 8, fontSize: 12, fontWeight: '800', color: C.amber },
  call: { marginTop: 8 },
  address: { fontSize: 13, lineHeight: 20, color: C.text },
});
