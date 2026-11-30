import React, { useCallback, useState } from 'react';
import { Image, Linking, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Check, Phone, Star } from 'lucide-react-native';

import {
  cancelDairyOrderApi,
  getDairyOrderApi,
  reviewDairyOrderApi,
  setDairyOrderStatusApi,
} from '../../api/dairyApi';
import { DAIRY_ROUTES } from '../../constants/dairyRoutes';
import {
  dairyErrorText,
  formatDairyQuantity,
  orderStatusLabel,
  orderStatusMeta,
  orderSteps,
  toDairyFailure,
} from '../../utils/dairyFormat';
import { formatDate, formatRupees } from '../../utils/marketFormat';
import useDairyLoad from '../../components/dairy/useDairyLoad';
import { Card, Input } from '../../components/dairy/DairyBits';
import { productImage } from '../../components/dairy/images';
import MarketHeader from '../../components/market/MarketHeader';
import { EmptyState, InfoRow, LoadingState, MarketButton, StatusPill } from '../../components/market/MarketBits';
import { MARKET_COLORS as C } from '../../components/market/theme';
import FeedbackModal, { useFeedbackModal } from '../../components/common/FeedbackModal';

export default function DairyOrderDetailsScreen({ navigation, route }) {
  const { t } = useTranslation();
  const { orderId } = route.params;
  const feedback = useFeedbackModal();
  const load = useCallback(() => getDairyOrderApi(orderId), [orderId]);
  const { data, error, loading, reload, setData } = useDairyLoad(load);

  const [busy, setBusy] = useState(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');

  const order = data?.order?._id === orderId ? data.order : null;

  const run = async (key, request) => {
    setBusy(key);
    try {
      setData(await request());
    } catch (failure) {
      feedback.error(t('dairy.order.updateFailed'), dairyErrorText(toDairyFailure(failure)));
      reload();
    } finally {
      setBusy(null);
    }
  };

  const confirmCancel = (title, request) =>
    feedback.confirm({
      title,
      message: t('dairy.order.cancelText'),
      confirmLabel: t('dairy.order.yesCancel'),
      destructive: true,
      onConfirm: () => run('CANCELLED', request),
    });

  const move = status => {
    const request = () => setDairyOrderStatusApi(orderId, status);

    if (status === 'CANCELLED') {
      confirmCancel(t('dairy.order.rejectTitle'), request);
    } else if (status === 'COMPLETED') {
      feedback.confirm({
        title: t('dairy.order.completeTitle'),
        message: t('dairy.order.completeText', { amount: formatRupees(order.total) }),
        confirmLabel: t('dairy.order.actions.COMPLETED'),
        onConfirm: () => run(status, request),
      });
    } else {
      run(status, request);
    }
  };

  if (!order) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
        <MarketHeader title={t('dairy.order.title')} onBack={() => navigation.goBack()} />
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

  const selling = order.myRole === 'SELLER';
  const address = order.deliveryAddress;
  const steps = orderSteps(order);
  const reached = new Set(order.history.map(entry => entry.status));
  const position = steps.indexOf(order.status);
  const phone = selling ? address.phoneNumber : order.seller?.phoneNumber;

  const shopAddress = [
    order.seller?.location?.address,
    order.seller?.location?.village,
    order.seller?.location?.district,
  ].filter(Boolean).join(', ');

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <MarketHeader title={t('dairy.order.title')} onBack={() => navigation.goBack()} />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={loading} onRefresh={reload} colors={[C.green]} />}
      >
        <Card>
          <StatusPill meta={orderStatusMeta(order)} />
          {order.status === 'CANCELLED' ? (
            <Text style={styles.meta}>
              {t(order.cancelledBy === 'SELLER' ? 'dairy.order.rejectedBySeller' : 'dairy.order.cancelledByBuyer')}
            </Text>
          ) : (
            steps.map((step, index) => {
              // the middle step may be skipped, so judge by position
              const done = index <= position || reached.has(step);
              return (
                <View key={step} style={styles.step}>
                  <View style={[styles.dot, done && styles.dotDone]}>
                    {done && <Check size={11} color={C.white} strokeWidth={4} />}
                  </View>
                  <Text style={[styles.stepText, done && styles.stepTextDone]}>
                    {orderStatusLabel(step)}
                  </Text>
                </View>
              );
            })
          )}
        </Card>

        <Card>
          {order.items.map(item => (
            <View key={item.product} style={styles.line}>
              <Image source={productImage(item.category, item.image)} style={styles.image} />
              <View style={styles.flex}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.meta}>
                  {formatDairyQuantity(item.quantity, item.unit, item.packSize)} × {formatRupees(item.price)}
                </Text>
              </View>
              <Text style={styles.name}>{formatRupees(item.total)}</Text>
            </View>
          ))}
          <InfoRow label={t('dairy.subtotal')} value={formatRupees(order.subtotal)} />
          <InfoRow label={t('dairy.deliveryCharge')} value={formatRupees(order.deliveryFee)} />
          <InfoRow label={t('dairy.total')} value={formatRupees(order.total)} />
          <InfoRow
            label={t('dairy.order.payment')}
            value={t(order.paymentStatus === 'PAID' ? 'dairy.order.paid' : 'dairy.order.payOnReceipt')}
          />
          <InfoRow label={t('dairy.checkout.howToGet')} value={t(`dairy.fulfilment.${order.fulfilment}`)} />
          <InfoRow label={t('dairy.checkout.note')} value={order.note} />
        </Card>

        <Card>
          <Text style={styles.heading}>
            {t(selling ? 'dairy.order.buyer' : 'dairy.order.seller')}
          </Text>
          {selling ? (
            <>
              <Text style={styles.name}>{address.fullName}</Text>
              {order.fulfilment === 'DELIVERY' && (
                <Text style={styles.meta}>
                  {[address.address, address.village, address.district, address.state, address.pincode]
                    .filter(Boolean)
                    .join(', ')}
                </Text>
              )}
            </>
          ) : (
            <TouchableOpacity
              disabled={!order.seller}
              onPress={() => navigation.navigate(DAIRY_ROUTES.SHOP, { sellerId: order.seller._id })}
            >
              <Text style={styles.name}>{order.seller?.businessName}</Text>
              <Text style={styles.meta}>{shopAddress}</Text>
            </TouchableOpacity>
          )}
          {phone ? (
            <MarketButton
              variant="outline"
              label={t('dairy.order.call', { phone })}
              icon={<Phone size={16} color={C.green} />}
              onPress={() => Linking.openURL(`tel:${phone}`).catch(() => {})}
              style={styles.button}
            />
          ) : (
            order.status === 'PENDING' && <Text style={styles.meta}>{t('dairy.order.phoneLater')}</Text>
          )}
        </Card>

        {order.nextStatuses.map(status => (
          <MarketButton
            key={status}
            variant={status === 'CANCELLED' ? 'danger' : status === order.nextStatuses[0] ? 'primary' : 'outline'}
            label={t(
              status === 'CANCELLED' && order.status === 'CONFIRMED'
                ? 'dairy.order.actions.CANCEL'
                : `dairy.order.actions.${status}`,
            )}
            loading={busy === status}
            disabled={!!busy}
            onPress={() => move(status)}
            style={styles.button}
          />
        ))}

        {order.canCancel && (
          <MarketButton
            variant="danger"
            label={t('dairy.order.cancelOrder')}
            loading={busy === 'CANCELLED'}
            disabled={!!busy}
            onPress={() => confirmCancel(t('dairy.order.cancelTitle'), () => cancelDairyOrderApi(orderId))}
            style={styles.button}
          />
        )}

        {order.canReview && (
          <Card>
            <Text style={styles.heading}>{t('dairy.order.rate')}</Text>
            <View style={styles.stars}>
              {[1, 2, 3, 4, 5].map(value => (
                <TouchableOpacity
                  key={value}
                  accessibilityLabel={t('dairy.order.stars', { count: value })}
                  hitSlop={6}
                  onPress={() => setRating(value)}
                >
                  <Star size={34} color={C.gold} fill={value <= rating ? C.gold : 'transparent'} />
                </TouchableOpacity>
              ))}
            </View>
            <Input placeholder={t('dairy.order.comment')} value={comment} onChangeText={setComment} maxLength={500} multiline />
            <MarketButton
              label={t('dairy.order.submitRating')}
              disabled={!rating || !!busy}
              loading={busy === 'review'}
              onPress={() => run('review', () => reviewDairyOrderApi(orderId, { rating, comment }))}
              style={styles.button}
            />
          </Card>
        )}

        {!!order.review?.rating && (
          <Card>
            <InfoRow label={t('dairy.order.rating')} value={`${order.review.rating} / 5`} />
            {!!order.review.comment && <Text style={styles.meta}>{order.review.comment}</Text>}
          </Card>
        )}

        <Text style={styles.meta}>{t('dairy.order.placedOn', { date: formatDate(order.createdAt) })}</Text>
      </ScrollView>
      <FeedbackModal {...feedback.modalProps} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  flex: { flex: 1 },
  content: { padding: 16, paddingBottom: 40 },
  heading: { fontSize: 12, fontWeight: '800', color: C.muted, marginBottom: 6 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 },
  dot: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#DDE3DF', alignItems: 'center', justifyContent: 'center' },
  dotDone: { backgroundColor: C.green },
  stepText: { fontSize: 13, fontWeight: '700', color: C.muted },
  stepTextDone: { color: C.dark, fontWeight: '900' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  image: { width: 54, height: 54, borderRadius: 12 },
  name: { fontSize: 13.5, fontWeight: '900', color: C.dark },
  meta: { fontSize: 11.5, color: C.muted, fontWeight: '600', marginTop: 6, lineHeight: 17 },
  button: { marginTop: 12 },
  stars: { flexDirection: 'row', gap: 8, justifyContent: 'center', marginVertical: 8 },
});
