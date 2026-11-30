import React, { useCallback, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Banknote, CircleCheck } from 'lucide-react-native';

import { useLiveRegionPrefill } from '../../context/LocationContext';
import { fetchDairyCart, placeDairyOrder } from '../../redux/slices/dairySlice';
import { DAIRY_ROUTES } from '../../constants/dairyRoutes';
import { PHONE_PATTERN, deliveryFeeFor, normalizePhone } from '../../utils/dairyData';
import { dairyErrorText, formatDairyQuantity } from '../../utils/dairyFormat';
import { formatRupees } from '../../utils/marketFormat';
import { Card, Choices, Input } from '../../components/dairy/DairyBits';
import MarketHeader from '../../components/market/MarketHeader';
import { EmptyState, InfoRow, MarketButton } from '../../components/market/MarketBits';
import { MARKET_COLORS as C } from '../../components/market/theme';
import FeedbackModal, { useFeedbackModal } from '../../components/common/FeedbackModal';

const modesFor = seller => [
  ...(seller.deliveryAvailable ? ['DELIVERY'] : []),
  ...(seller.pickupAvailable ? ['PICKUP'] : []),
];

export default function DairyCheckoutScreen({ navigation }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const feedback = useFeedbackModal();
  const user = useSelector(state => state.auth.user);
  const { cart, placing } = useSelector(state => state.dairy);

  const [address, setAddress] = useState({
    fullName: user?.fullName || '',
    phoneNumber: user?.phoneNumber || '',
    address: '',
    village: user?.village || '',
    district: '',
    state: '',
    pincode: '',
  });
  useLiveRegionPrefill(setAddress);

  // only the shops the buyer changed; the rest use their first option
  const [picked, setPicked] = useState({});
  const [notes, setNotes] = useState({});
  // keeps the empty cart message off while the success message shows
  const [placed, setPlaced] = useState(false);

  useFocusEffect(
    useCallback(() => {
      dispatch(fetchDairyCart());
    }, [dispatch]),
  );

  const set = key => value => setAddress(previous => ({ ...previous, [key]: value }));

  const fulfilments = Object.fromEntries(
    cart.sellers.map(({ seller }) => [
      seller._id,
      picked[seller._id] || modesFor(seller)[0],
    ]),
  );
  const needsDelivery = Object.values(fulfilments).includes('DELIVERY');

  const fees = cart.sellers.reduce(
    (sum, group) =>
      sum + deliveryFeeFor(group.seller, group.subtotal, fulfilments[group.seller._id]),
    0,
  );

  const validate = () => {
    if (!address.fullName.trim()) return t('dairy.errors.owner_name');
    if (!PHONE_PATTERN.test(normalizePhone(address.phoneNumber))) return t('dairy.errors.phone');
    if (needsDelivery) {
      if (!address.address.trim()) return t('dairy.errors.address');
      if (!/^\d{6}$/.test(address.pincode.trim())) return t('dairy.errors.pincode');
    }
    return null;
  };

  const submit = async () => {
    const problem = validate();

    if (problem) {
      feedback.error(t('dairy.checkout.check'), problem);
      return;
    }

    try {
      setPlaced(true);
      await dispatch(
        placeDairyOrder({ deliveryAddress: address, fulfilments, notes }),
      ).unwrap();

      feedback.success(t('dairy.checkout.placed'), t('dairy.checkout.placedText'), {
        primaryLabel: t('dairy.checkout.viewOrders'),
        dismissable: false,
        onPrimary: () => navigation.replace(DAIRY_ROUTES.ORDERS, { role: 'buying' }),
      });
    } catch (failure) {
      setPlaced(false);
      feedback.error(t('dairy.checkout.failed'), dairyErrorText(failure));
      dispatch(fetchDairyCart());
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <MarketHeader title={t('dairy.checkout.title')} onBack={() => navigation.goBack()} />
      {!cart.itemCount && !placed ? (
        <EmptyState
          title={t('dairy.cart.emptyTitle')}
          actionLabel={t('dairy.cart.browse')}
          onAction={() => navigation.navigate(DAIRY_ROUTES.HOME)}
        />
      ) : (
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            {cart.sellers.map(group => {
              const id = group.seller._id;
              const fee = deliveryFeeFor(group.seller, group.subtotal, fulfilments[id]);

              return (
                <Card key={id}>
                  <Text style={styles.shop}>{group.seller.businessName}</Text>
                  {group.items.map(item => (
                    <InfoRow
                      key={item.product._id}
                      label={`${item.product.name} · ${formatDairyQuantity(item.quantity, item.product.unit, item.product.packSize)}`}
                      value={formatRupees(item.total)}
                    />
                  ))}
                  <Choices
                    label={t('dairy.checkout.howToGet')}
                    value={fulfilments[id]}
                    onChange={mode => setPicked(previous => ({ ...previous, [id]: mode }))}
                    options={modesFor(group.seller).map(mode => ({
                      key: mode,
                      label: t(`dairy.fulfilment.${mode}`),
                    }))}
                  />
                  {fulfilments[id] === 'DELIVERY' && (
                    <InfoRow label={t('dairy.deliveryCharge')} value={fee ? formatRupees(fee) : t('dairy.free')} />
                  )}
                  <Input
                    label={t('dairy.checkout.note')}
                    placeholder={t('dairy.checkout.notePlaceholder')}
                    value={notes[id] || ''}
                    maxLength={300}
                    onChangeText={value => setNotes(previous => ({ ...previous, [id]: value }))}
                  />
                </Card>
              );
            })}

            <Card>
              <Text style={styles.shop}>
                {needsDelivery ? t('dairy.checkout.deliveryDetails') : t('dairy.checkout.contactDetails')}
              </Text>
              <Input label={`${t('dairy.fields.fullName')} *`} value={address.fullName} onChangeText={set('fullName')} maxLength={100} />
              <Input label={`${t('dairy.fields.phone')} *`} value={address.phoneNumber} onChangeText={set('phoneNumber')} keyboardType="phone-pad" maxLength={14} />
              {needsDelivery && (
                <>
                  <Input label={`${t('dairy.fields.address')} *`} value={address.address} onChangeText={set('address')} maxLength={300} multiline />
                  <Input label={t('dairy.fields.village')} value={address.village} onChangeText={set('village')} />
                  <Input label={t('dairy.fields.district')} value={address.district} onChangeText={set('district')} />
                  <Input label={t('dairy.fields.state')} value={address.state} onChangeText={set('state')} />
                  <Input label={`${t('dairy.fields.pincode')} *`} value={address.pincode} onChangeText={set('pincode')} keyboardType="number-pad" maxLength={6} />
                </>
              )}
            </Card>

            <Card>
              <View style={styles.cod}>
                <Banknote size={20} color={C.green} />
                <Text style={styles.codText}>{t('dairy.checkout.cod')}</Text>
              </View>
              <InfoRow label={t('dairy.subtotal')} value={formatRupees(cart.subtotal)} />
              <InfoRow label={t('dairy.deliveryCharge')} value={formatRupees(fees)} />
              <View style={styles.totalRow}>
                <Text style={styles.shop}>{t('dairy.total')}</Text>
                <Text style={styles.grand}>{formatRupees(cart.subtotal + fees)}</Text>
              </View>
            </Card>

            <MarketButton
              label={t('dairy.checkout.placeOrder')}
              icon={<CircleCheck size={18} color={C.white} />}
              loading={placing}
              disabled={!cart.itemCount}
              onPress={submit}
              style={styles.submit}
            />
          </ScrollView>
        </KeyboardAvoidingView>
      )}
      <FeedbackModal {...feedback.modalProps} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  flex: { flex: 1 },
  content: { padding: 16, paddingBottom: 40 },
  shop: { fontSize: 14.5, fontWeight: '900', color: C.dark },
  cod: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 },
  codText: { flex: 1, fontSize: 12.5, fontWeight: '800', color: C.text },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  grand: { fontSize: 19, fontWeight: '900', color: C.green },
  submit: { marginTop: 18 },
});
