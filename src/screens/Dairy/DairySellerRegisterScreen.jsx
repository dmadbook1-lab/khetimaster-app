import React, { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Camera, CircleCheck, MapPin, Save, Store, Truck } from 'lucide-react-native';

import { useLiveRegionPrefill } from '../../context/LocationContext';
import { registerDairySeller, updateDairySeller } from '../../redux/slices/dairySlice';
import { DAIRY_ROUTES } from '../../constants/dairyRoutes';
import { MILK_TYPES, SELLER_TYPES } from '../../utils/dairyData';
import {
  dairyErrorText,
  milkTypeLabel,
  sellerTypeLabel,
  validateSellerForm,
} from '../../utils/dairyFormat';
import { pickNurseryImages } from '../../utils/nurseryImagePicker';
import { uploadNurseryImages } from '../../utils/nurseryCloudinary';
import { buildSellerPayload, initialSellerForm } from '../../components/dairy/sellerForm';
import { Card, Choices, DairyHero, Input, SwitchRow, TopInset } from '../../components/dairy/DairyBits';
import { SectionHeading } from '../../components/labour/FormBits';
import { MarketButton } from '../../components/market/MarketBits';
import { MARKET_COLORS as C } from '../../components/market/theme';
import FeedbackModal, { useFeedbackModal } from '../../components/common/FeedbackModal';

/*
 * Register as a dairy seller, or edit the shop (the dashboard opens it
 * with {edit: true}).
 */
export default function DairySellerRegisterScreen({ navigation }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const feedback = useFeedbackModal();
  const user = useSelector(state => state.auth.user);
  const { seller, saving } = useSelector(state => state.dairy);
  const [isEdit] = useState(Boolean(seller));

  const [form, setForm] = useState(() => initialSellerForm(seller, user));
  useLiveRegionPrefill(setForm, 'location');
  const [photo, setPhoto] = useState(null);
  const [uploading, setUploading] = useState(false);

  const set = key => value => setForm(previous => ({ ...previous, [key]: value }));
  const setPlace = key => value =>
    setForm(previous => ({ ...previous, location: { ...previous.location, [key]: value } }));

  const choosePhoto = async () => {
    try {
      const [asset] = await pickNurseryImages({ selectionLimit: 1 });
      if (asset) setPhoto(asset);
    } catch (error) {
      feedback.error(t('dairy.photoFailed'), error?.message);
    }
  };

  const submit = async () => {
    const problem = validateSellerForm(form);

    if (problem) {
      feedback.error(t('dairy.register.check'), problem);
      return;
    }

    try {
      let image = form.photo;

      if (photo) {
        setUploading(true);
        [image] = await uploadNurseryImages([photo]);
        setForm(previous => ({ ...previous, photo: image }));
        setPhoto(null);
        setUploading(false);
      }

      const save = isEdit ? updateDairySeller : registerDairySeller;
      await dispatch(save(buildSellerPayload({ ...form, photo: image }))).unwrap();

      feedback.success(
        t(isEdit ? 'dairy.register.updated' : 'dairy.register.done'),
        t(isEdit ? 'dairy.register.updatedText' : 'dairy.register.doneText'),
        {
          primaryLabel: t(isEdit ? 'common.ok' : 'dairy.register.addFirst'),
          dismissable: false,
          onPrimary: () => {
            if (isEdit) {
              navigation.goBack();
              return;
            }
            navigation.replace(DAIRY_ROUTES.PRODUCT_FORM);
          },
        },
      );
    } catch (failure) {
      setUploading(false);
      feedback.error(t('dairy.register.failed'), dairyErrorText(failure));
    }
  };

  const preview = photo?.uri || form.photo;

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right']}>
      <TopInset />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
          <DairyHero
            title={t(isEdit ? 'dairy.register.editTitle' : 'dairy.register.title')}
            subtitle={t('dairy.register.subtitle')}
            onBack={() => navigation.goBack()}
          />

          <View style={styles.body}>
            <SectionHeading icon={<Store />} title={t('dairy.register.yourDairy')} />
            <Card>
              <TouchableOpacity style={styles.photo} onPress={choosePhoto} accessibilityRole="button">
                {preview ? (
                  <Image source={{ uri: preview }} style={styles.photoImage} />
                ) : (
                  <>
                    <Camera size={24} color={C.green} />
                    <Text style={styles.photoText}>{t('dairy.register.addPhoto')}</Text>
                  </>
                )}
              </TouchableOpacity>
              <Input label={`${t('dairy.fields.businessName')} *`} value={form.businessName} onChangeText={set('businessName')} placeholder={t('dairy.register.businessPlaceholder')} maxLength={100} />
              <Input label={`${t('dairy.fields.owner')} *`} value={form.ownerName} onChangeText={set('ownerName')} maxLength={100} />
              <Input label={`${t('dairy.fields.phone')} *`} value={form.phoneNumber} onChangeText={set('phoneNumber')} keyboardType="phone-pad" maxLength={14} hint={t('dairy.register.phoneHint')} />
              <Choices
                label={`${t('dairy.fields.sellerType')} *`}
                value={form.sellerType}
                onChange={set('sellerType')}
                options={SELLER_TYPES.map(key => ({ key, label: sellerTypeLabel(key) }))}
              />
              <Choices
                multiple
                label={t('dairy.fields.milkSources')}
                value={form.milkSources}
                onChange={set('milkSources')}
                options={MILK_TYPES.filter(key => key !== 'mixed').map(key => ({ key, label: milkTypeLabel(key) }))}
              />
              <Input label={t('dairy.fields.about')} value={form.description} onChangeText={set('description')} placeholder={t('dairy.register.aboutPlaceholder')} maxLength={1000} multiline />
              <Input label={t('dairy.fields.fssaiOptional')} value={form.fssaiNumber} onChangeText={set('fssaiNumber')} keyboardType="number-pad" maxLength={14} hint={t('dairy.register.fssaiHint')} />
            </Card>

            <SectionHeading icon={<MapPin />} title={t('dairy.fields.location')} />
            <Card>
              <Input label={t('dairy.fields.address')} value={form.location.address} onChangeText={setPlace('address')} maxLength={300} />
              <Input label={t('dairy.fields.village')} value={form.location.village} onChangeText={setPlace('village')} />
              <Input label={t('dairy.fields.taluka')} value={form.location.taluka} onChangeText={setPlace('taluka')} />
              <Input label={`${t('dairy.fields.district')} *`} value={form.location.district} onChangeText={setPlace('district')} />
              <Input label={t('dairy.fields.state')} value={form.location.state} onChangeText={setPlace('state')} />
              <Input label={t('dairy.fields.pincode')} value={form.location.pincode} onChangeText={setPlace('pincode')} keyboardType="number-pad" maxLength={6} />
            </Card>

            <SectionHeading icon={<Truck />} title={t('dairy.register.howBuyersGet')} />
            <Card>
              <SwitchRow label={t('dairy.register.pickup')} value={form.pickupAvailable} onValueChange={set('pickupAvailable')} />
              <SwitchRow label={t('dairy.register.delivery')} value={form.deliveryAvailable} onValueChange={set('deliveryAvailable')} />
              {form.deliveryAvailable && (
                <>
                  <Input label={t('dairy.fields.deliveryAreas')} value={form.deliveryAreas} onChangeText={set('deliveryAreas')} placeholder={t('dairy.register.areasPlaceholder')} maxLength={300} />
                  <Input label={t('dairy.fields.deliveryFee')} value={form.deliveryFee} onChangeText={set('deliveryFee')} keyboardType="decimal-pad" placeholder="0" />
                  <Input label={t('dairy.fields.freeDeliveryAbove')} value={form.freeDeliveryAbove} onChangeText={set('freeDeliveryAbove')} keyboardType="decimal-pad" />
                </>
              )}
              <Input label={t('dairy.fields.minOrderAmount')} value={form.minOrderAmount} onChangeText={set('minOrderAmount')} keyboardType="decimal-pad" placeholder="0" />
            </Card>

            <Text style={styles.rules}>{t('dairy.register.rules')}</Text>

            <MarketButton
              label={uploading ? t('dairy.uploading') : t(isEdit ? 'dairy.save' : 'dairy.register.submit')}
              icon={isEdit ? <Save size={18} color={C.white} /> : <CircleCheck size={18} color={C.white} />}
              loading={saving || uploading}
              onPress={submit}
              style={styles.submit}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      <FeedbackModal {...feedback.modalProps} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  flex: { flex: 1 },
  scroll: { paddingBottom: 40 },
  body: { paddingHorizontal: 16 },
  photo: {
    height: 140,
    borderRadius: 16,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: C.green,
    backgroundColor: C.lightGreen,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  photoImage: { width: '100%', height: '100%' },
  photoText: { marginTop: 6, color: C.green, fontWeight: '800', fontSize: 12 },
  rules: { marginTop: 14, fontSize: 11.5, lineHeight: 17, color: C.muted, fontWeight: '600' },
  submit: { marginTop: 18 },
});
