import React, { useCallback, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Banknote, CircleCheck, MapPin, UserRound } from 'lucide-react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';

import { useLiveRegionPrefill } from '../../context/LocationContext';
import { CheckoutSteps, ShopHeader } from '../../components/agriproducts/agriUi';
import BillCard from '../../components/agriproducts/BillCard';
import {
  EmptyState,
  LoadingState,
  MarketButton,
} from '../../components/market/MarketBits';
import { MARKET_COLORS as C, MARKET_SHADOW } from '../../components/market/theme';
import {
  Field,
  FormCard,
  FormInput,
  SectionHeading,
} from '../../components/labour/FormBits';
import FeedbackModal, {
  useFeedbackModal,
} from '../../components/common/FeedbackModal';
import { fetchAgriCart, placeAgriOrder } from '../../redux/slices/agriCartSlice';
import { AGRI_ROUTES } from '../../constants/agriRoutes';
import { validateAddress } from '../../utils/nurseryFormat';
import { formatRupees } from '../../utils/marketFormat';

const initialAddress = user => ({
  fullName: user?.fullName || '',
  phoneNumber: user?.phoneNumber || '',
  address: '',
  village: user?.village || '',
  taluka: user?.taluka || '',
  district: user?.district || '',
  state: user?.state || '',
  pincode: '',
});

export default function CheckoutScreen({ navigation }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();
  const feedback = useFeedbackModal();
  const user = useSelector(state => state.auth.user);
  const { cart, loaded, placing } = useSelector(state => state.agriCart);

  const [form, setForm] = useState(() => initialAddress(user));
  const [errorField, setErrorField] = useState(null);
  useLiveRegionPrefill(setForm);

  useFocusEffect(
    useCallback(() => {
      dispatch(fetchAgriCart());
    }, [dispatch]),
  );

  const setField = (key, value) => {
    setForm(previous => ({ ...previous, [key]: value }));
    if (errorField === key) setErrorField(null);
  };

  const place = async () => {
    const { address, error, field } = validateAddress(form);

    if (error) {
      setErrorField(field);
      feedback.error(t('agriShop.checkDetails'), error);
      return;
    }

    try {
      const result = await dispatch(placeAgriOrder(address)).unwrap();
      navigation.replace(AGRI_ROUTES.SUCCESS, {
        orders: result.data,
        total: result.total,
      });
    } catch (message) {
      dispatch(fetchAgriCart());
      feedback.error(t('agriShop.couldNotOrder'), String(message), {
        primaryLabel: t('agriShop.reviewCart'),
        onPrimary: () => navigation.navigate(AGRI_ROUTES.CART),
      });
    }
  };

  const input = (key, label, props = {}) => (
    <Field label={label}>
      <FormInput
        value={form[key]}
        onChangeText={value =>
          setField(key, props.digits ? value.replace(/\D/g, '') : value)
        }
        placeholder={label}
        style={[props.multiline && styles.textArea, errorField === key && styles.inputError]}
        {...props}
      />
    </Field>
  );

  const header = (
    <ShopHeader
      navigation={navigation}
      title={t('agriShop.checkout')}
      labels={{ back: t('common.back') }}
    />
  );

  if (!loaded) {
    return (
      <View style={styles.screen}>
        {header}
        <LoadingState />
      </View>
    );
  }

  if (!cart.items.length) {
    return (
      <View style={styles.screen}>
        {header}
        <EmptyState
          title={t('agriShop.cartIsEmpty')}
          message={t('agriShop.cartIsEmptyMessage')}
          actionLabel={t('agriShop.browseProducts')}
          onAction={() => navigation.navigate(AGRI_ROUTES.HOME)}
        />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      {header}
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          <CheckoutSteps current={1} />

          <SectionHeading icon={<UserRound size={16} />} title={t('agriShop.receiver')} />
          <FormCard>
            {input('fullName', t('agriShop.fullName'), { maxLength: 100 })}
            {input('phoneNumber', t('agriShop.phoneNumber'), {
              keyboardType: 'phone-pad',
              maxLength: 15,
            })}
          </FormCard>

          <SectionHeading icon={<MapPin size={16} />} title={t('agriShop.deliveryAddress')} />
          <FormCard>
            {input('address', t('agriShop.houseStreet'), { multiline: true, maxLength: 300 })}
            {input('village', t('agriShop.village'))}
            {input('taluka', t('agriShop.taluka'))}
            {input('district', t('agriShop.district'))}
            {input('state', t('agriShop.state'))}
            {input('pincode', t('agriShop.pincode'), {
              keyboardType: 'number-pad',
              maxLength: 6,
              digits: true,
            })}
          </FormCard>

          <SectionHeading icon={<Banknote size={16} />} title={t('agriShop.orderSummary')} />
          <View style={styles.card}>
            {cart.items.map(item => (
              <View key={item._id} style={styles.line}>
                <Text style={styles.lineName} numberOfLines={2}>
                  {item.name} · {item.variantLabel} × {item.quantity}
                </Text>
                <Text style={styles.lineTotal}>{formatRupees(item.total)}</Text>
              </View>
            ))}
          </View>
          <BillCard bill={cart} />

          <View style={[styles.card, styles.payCard]}>
            <Banknote size={22} color={C.green} />
            <View style={styles.flex}>
              <Text style={styles.payTitle}>{t('agriShop.cashOnDelivery')}</Text>
              <Text style={styles.payText}>{t('agriShop.codExplainer')}</Text>
            </View>
            <CircleCheck size={20} color={C.green} />
          </View>
        </ScrollView>

        <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 10 }]}>
          <MarketButton
            label={t('agriShop.placeOrder', { amount: formatRupees(cart.total) })}
            loading={placing}
            disabled={placing}
            onPress={place}
          />
        </View>
      </KeyboardAvoidingView>
      <FeedbackModal {...feedback.modalProps} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  flex: { flex: 1 },
  content: { padding: 14, paddingBottom: 30, gap: 12 },
  textArea: { minHeight: 76, textAlignVertical: 'top' },
  inputError: { borderColor: C.red, borderWidth: 1.5 },
  card: { padding: 14, borderRadius: 18, backgroundColor: C.white, ...MARKET_SHADOW },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 5 },
  lineName: { flex: 1, fontSize: 12.5, fontWeight: '700', color: C.text },
  lineTotal: { fontSize: 13, fontWeight: '900', color: C.dark },
  payCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  payTitle: { fontSize: 14, fontWeight: '900', color: C.dark },
  payText: { marginTop: 2, fontSize: 11.5, fontWeight: '700', color: C.muted },
  bottomBar: {
    paddingHorizontal: 16,
    paddingTop: 10,
    backgroundColor: C.white,
    borderTopWidth: 1,
    borderColor: C.border,
  },
});
