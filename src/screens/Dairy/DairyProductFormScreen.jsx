import React, { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { ImagePlus, Plus, Save, Trash2 } from 'lucide-react-native';

import { createDairyProductApi, updateDairyProductApi } from '../../api/dairyApi';
import {
  DAIRY_CATEGORY_KEYS,
  MAX_PRODUCT_IMAGES,
  MILK_TYPES,
  unitsFor,
} from '../../utils/dairyData';
import {
  buildProductPayload,
  categoryLabel,
  dairyErrorText,
  milkTypeLabel,
  toDairyFailure,
  unitLabel,
  validateProductForm,
} from '../../utils/dairyFormat';
import { pickNurseryImages } from '../../utils/nurseryImagePicker';
import { uploadNurseryImages } from '../../utils/nurseryCloudinary';
import { Card, Choices, Input } from '../../components/dairy/DairyBits';
import { CATEGORY_IMAGES } from '../../components/dairy/images';
import MarketHeader from '../../components/market/MarketHeader';
import { MarketButton } from '../../components/market/MarketBits';
import { MARKET_COLORS as C } from '../../components/market/theme';
import FeedbackModal, { useFeedbackModal } from '../../components/common/FeedbackModal';

const text = value => (value === null || value === undefined ? '' : String(value));

const initialForm = product => ({
  category: product?.category || '',
  unit: product?.unit || '',
  milkType: product?.milkType || null,
  name: product?.name || '',
  packSize: product?.packSize || '',
  description: product?.description || '',
  price: text(product?.price),
  stock: text(product?.stock),
  minOrder: text(product?.minOrder),
  shelfLifeDays: text(product?.shelfLifeDays),
  images: product?.images || [],
});

export default function DairyProductFormScreen({ navigation, route }) {
  const { t } = useTranslation();
  const product = route?.params?.product || null;
  const isEdit = Boolean(product);
  const feedback = useFeedbackModal();

  const [form, setForm] = useState(() => initialForm(product));
  const [assets, setAssets] = useState([]);
  const [busy, setBusy] = useState(false);

  const set = key => value => setForm(previous => ({ ...previous, [key]: value }));

  const chooseCategory = category =>
    setForm(previous => ({
      ...previous,
      category,
      unit: unitsFor(category).includes(previous.unit) ? previous.unit : unitsFor(category)[0],
    }));

  // quantities depend on the unit, so a new unit starts them again
  const chooseUnit = unit =>
    setForm(previous =>
      unit === previous.unit ? previous : { ...previous, unit, stock: '', minOrder: '' },
    );

  const imageCount = form.images.length + assets.length;

  const addPhotos = async () => {
    try {
      const picked = await pickNurseryImages({ selectionLimit: MAX_PRODUCT_IMAGES - imageCount });
      if (picked.length) {
        setAssets(previous => [...previous, ...picked].slice(0, MAX_PRODUCT_IMAGES));
      }
    } catch (error) {
      feedback.error(t('dairy.photoFailed'), error?.message);
    }
  };

  const submit = async () => {
    const problem = validateProductForm(form, { isCreate: !isEdit });

    if (problem) {
      feedback.error(t('dairy.productForm.check'), problem);
      return;
    }

    setBusy(true);

    try {
      let images = form.images;

      if (assets.length) {
        images = [...images, ...(await uploadNurseryImages(assets))];
        // keep them if saving fails, so a retry does not upload twice
        setForm(previous => ({ ...previous, images }));
        setAssets([]);
      }

      const stockChanged =
        !isEdit || form.unit !== product.unit || Number(form.stock) !== product.stock;
      const payload = buildProductPayload({ ...form, images }, { includeStock: stockChanged });

      if (isEdit) await updateDairyProductApi(product._id, payload);
      else await createDairyProductApi(payload);

      feedback.success(
        t(isEdit ? 'dairy.productForm.updated' : 'dairy.productForm.added'),
        t('dairy.productForm.savedText'),
        {
          primaryLabel: t('common.ok'),
          dismissable: false,
          onPrimary: () => navigation.goBack(),
        },
      );
    } catch (error) {
      feedback.error(
        t('dairy.productForm.failed'),
        dairyErrorText(toDairyFailure(error)),
      );
    } finally {
      setBusy(false);
    }
  };

  const previews = [
    ...form.images.map(uri => ({ uri, saved: true })),
    ...assets.map(asset => ({ uri: asset.uri, saved: false })),
  ];

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <MarketHeader
        title={t(isEdit ? 'dairy.productForm.editTitle' : 'dairy.productForm.addTitle')}
        onBack={() => navigation.goBack()}
      />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Card>
            <Choices
              label={`${t('dairy.fields.category')} *`}
              value={form.category}
              onChange={chooseCategory}
              options={DAIRY_CATEGORY_KEYS.map(key => ({ key, label: categoryLabel(key) }))}
            />
            {!!form.category && (
              <>
                <Choices
                  label={form.category === 'other' ? t('dairy.fields.milkType') : `${t('dairy.fields.milkType')} *`}
                  value={form.milkType}
                  onChange={set('milkType')}
                  options={MILK_TYPES.map(key => ({ key, label: milkTypeLabel(key) }))}
                />
                <Choices
                  label={`${t('dairy.fields.soldBy')} *`}
                  value={form.unit}
                  onChange={chooseUnit}
                  options={unitsFor(form.category).map(key => ({ key, label: unitLabel(key) }))}
                />
              </>
            )}
            <Input label={`${t('dairy.fields.productName')} *`} value={form.name} onChangeText={set('name')} placeholder={t('dairy.productForm.namePlaceholder')} maxLength={100} />
            {form.unit === 'packet' && (
              <Input label={`${t('dairy.fields.packSize')} *`} value={form.packSize} onChangeText={set('packSize')} placeholder={t('dairy.productForm.packPlaceholder')} maxLength={40} />
            )}
          </Card>

          <Card>
            <Input label={`${t('dairy.fields.pricePer', { unit: unitLabel(form.unit || 'kg') })} *`} value={form.price} onChangeText={set('price')} keyboardType="decimal-pad" placeholder="0" />
            <Input
              label={`${t('dairy.fields.stock', { unit: unitLabel(form.unit || 'kg') })} *`}
              value={form.stock}
              onChangeText={set('stock')}
              keyboardType="decimal-pad"
              placeholder="0"
              hint={t(isEdit ? 'dairy.productForm.stockHintEdit' : 'dairy.productForm.stockHint')}
            />
            <Input label={t('dairy.fields.minOrder')} value={form.minOrder} onChangeText={set('minOrder')} keyboardType="decimal-pad" />
            <Input label={t('dairy.fields.shelfLifeDays')} value={form.shelfLifeDays} onChangeText={set('shelfLifeDays')} keyboardType="number-pad" maxLength={3} />
            <Input label={t('dairy.fields.about')} value={form.description} onChangeText={set('description')} placeholder={t('dairy.productForm.aboutPlaceholder')} maxLength={1000} multiline />
          </Card>

          <Card>
            <Text style={styles.heading}>{t('dairy.productForm.photos')}</Text>
            <Text style={styles.hint}>{t('dairy.productForm.photoHint', { count: MAX_PRODUCT_IMAGES })}</Text>
            <ScrollView horizontal contentContainerStyle={styles.images}>
              {previews.map(({ uri, saved }) => (
                <View key={uri}>
                  <Image source={{ uri }} style={styles.image} />
                  <TouchableOpacity
                    accessibilityLabel={t('common.delete')}
                    style={styles.remove}
                    onPress={() =>
                      saved
                        ? set('images')(form.images.filter(item => item !== uri))
                        : setAssets(previous => previous.filter(item => item.uri !== uri))
                    }
                  >
                    <Trash2 size={13} color={C.white} />
                  </TouchableOpacity>
                </View>
              ))}
              {!previews.length && !!form.category && (
                <Image source={CATEGORY_IMAGES[form.category]} style={[styles.image, styles.sample]} />
              )}
              {imageCount < MAX_PRODUCT_IMAGES && (
                <TouchableOpacity style={styles.add} onPress={addPhotos}>
                  <ImagePlus size={24} color={C.green} />
                  <Text style={styles.addText}>{t('dairy.register.addPhoto')}</Text>
                </TouchableOpacity>
              )}
            </ScrollView>
          </Card>

          <MarketButton
            label={t(isEdit ? 'dairy.save' : 'dairy.productForm.submit')}
            icon={isEdit ? <Save size={18} color={C.white} /> : <Plus size={18} color={C.white} />}
            loading={busy}
            onPress={submit}
            style={styles.submit}
          />
        </ScrollView>
      </KeyboardAvoidingView>
      <FeedbackModal {...feedback.modalProps} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  flex: { flex: 1 },
  content: { padding: 16, paddingBottom: 40 },
  heading: { fontSize: 14, fontWeight: '900', color: C.dark },
  hint: { fontSize: 11, color: C.muted, marginTop: 4, fontWeight: '600' },
  images: { gap: 10, paddingTop: 12 },
  image: { width: 96, height: 96, borderRadius: 14 },
  sample: { opacity: 0.45 },
  remove: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  add: {
    width: 96,
    height: 96,
    borderRadius: 14,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: C.green,
    backgroundColor: C.lightGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addText: { marginTop: 4, fontSize: 10.5, fontWeight: '800', color: C.green, textAlign: 'center' },
  submit: { marginTop: 18 },
});
