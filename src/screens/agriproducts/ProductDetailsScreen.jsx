import React, { useCallback, useRef, useState } from 'react';
import {
  Dimensions,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import {
  Banknote,
  Check,
  FlaskConical,
  PackageCheck,
  Star,
  Store,
} from 'lucide-react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';

import { ProductImage, ShopHeader } from '../../components/agriproducts/agriUi';
import ProductCard from '../../components/agriproducts/ProductCard';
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
import Toast, { useToast } from '../../components/common/Toast';
import FeedbackModal, {
  useFeedbackModal,
} from '../../components/common/FeedbackModal';
import { getAgriProductApi } from '../../api/agriApi';
import {
  addToAgriCart,
  agriError,
  fetchAgriCart,
} from '../../redux/slices/agriCartSlice';
import { AGRI_ROUTES } from '../../constants/agriRoutes';
import { categoryLabel } from '../../utils/agriFormat';
import { formatRupees } from '../../utils/marketFormat';
import { formatDate } from '../../utils/dateFormat';

const { width } = Dimensions.get('window');
const GALLERY_WIDTH = width - 28;

const USAGE = [
  ['dosage', 'agriShop.dosage'],
  ['method', 'agriShop.method'],
  ['cropStage', 'agriShop.cropStage'],
  ['safety', 'agriShop.safety'],
];

function Section({ title, children }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function Stars({ rating, size = 12 }) {
  return (
    <View style={styles.stars}>
      {[1, 2, 3, 4, 5].map(value => (
        <Star
          key={value}
          size={size}
          color={C.gold}
          fill={value <= Math.round(rating) ? C.gold : 'transparent'}
        />
      ))}
    </View>
  );
}

function Gallery({ images }) {
  const [page, setPage] = useState(0);
  const scrollRef = useRef(null);

  if (!images?.length) {
    return (
      <View style={styles.galleryCard}>
        <ProductImage style={styles.galleryImage} iconSize={72} />
      </View>
    );
  }

  const show = index => {
    setPage(index);
    scrollRef.current?.scrollTo({ x: index * GALLERY_WIDTH, animated: true });
  };

  return (
    <View>
      <View style={styles.galleryCard}>
        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={event =>
            setPage(Math.round(event.nativeEvent.contentOffset.x / GALLERY_WIDTH))
          }
        >
          {images.map(uri => (
            <View key={uri} style={styles.gallerySlide}>
              <ProductImage uri={uri} style={styles.galleryImage} />
            </View>
          ))}
        </ScrollView>
        {images.length > 1 && (
          <View style={styles.counter}>
            <Text style={styles.counterText}>
              {page + 1}/{images.length}
            </Text>
          </View>
        )}
      </View>
      {images.length > 1 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.thumbs}
        >
          {images.map((uri, i) => (
            <TouchableOpacity
              key={uri}
              activeOpacity={0.85}
              onPress={() => show(i)}
              style={[styles.thumb, i === page && styles.thumbActive]}
            >
              <ProductImage uri={uri} style={styles.thumbImage} iconSize={18} />
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

export default function ProductDetailsScreen({ navigation, route }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const feedback = useFeedbackModal();
  const busyId = useSelector(state => state.agriCart.busyId);
  const productId = route?.params?.productId;

  const [state, setState] = useState({ data: null, error: null });
  const [variantId, setVariantId] = useState(null);
  const [quantity, setQuantity] = useState(1);

  const load = useCallback(async () => {
    try {
      const result = await getAgriProductApi(productId);
      setState({ data: result, error: null });
    } catch (error) {
      setState({ data: null, error: agriError(error, 'agriShop.couldNotLoad') });
    }
  }, [productId]);

  useFocusEffect(
    useCallback(() => {
      load();
      dispatch(fetchAgriCart());
    }, [dispatch, load]),
  );

  const product = state.data?.data;

  if (!product) {
    return (
      <View style={styles.screen}>
        <ShopHeader navigation={navigation} title="" showCart />
        {state.error ? (
          <EmptyState
            title={t('agriShop.couldNotLoad')}
            message={state.error}
            actionLabel={t('agriShop.tryAgain')}
            onAction={load}
          />
        ) : (
          <LoadingState />
        )}
      </View>
    );
  }

  const variant =
    product.variants.find(v => v._id === (variantId || product.defaultVariantId)) ||
    product.variants[0];
  const available = variant?.stock > 0;
  const count = Math.min(quantity, Math.max(variant?.stock || 1, 1));
  const adding = busyId === variant?._id;

  const add = async buyNow => {
    try {
      await dispatch(
        addToAgriCart({ productId: product._id, variantId: variant._id, quantity: count }),
      ).unwrap();
      if (buyNow) navigation.navigate(AGRI_ROUTES.CART);
      else toast.show(t('agriShop.addedToCart'));
    } catch (message) {
      feedback.error(t('agriShop.couldNotAdd'), String(message));
    }
  };

  const usage = USAGE.filter(([key]) => product.usage?.[key]);

  return (
    <View style={styles.screen}>
      <ShopHeader
        navigation={navigation}
        title={product.name}
        subtitle={categoryLabel(product.category)}
        showCart
        labels={{ cart: t('agriShop.cart'), back: t('common.back') }}
      />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <Gallery images={product.images} />

        <View style={styles.summary}>
          {!!product.brand && <Text style={styles.brand}>{product.brand}</Text>}
          <Text style={styles.name}>{product.name}</Text>

          {product.totalReviews > 0 && (
            <View style={styles.ratingRow}>
              <Stars rating={product.rating} size={14} />
              <Text style={styles.ratingText}>
                {product.rating} · {t('agriShop.reviewCount', { count: product.totalReviews })}
              </Text>
            </View>
          )}

          {!!product.composition && (
            <View style={styles.composition}>
              <FlaskConical size={13} color={C.blue} strokeWidth={2.4} />
              <Text style={styles.compositionText}>{product.composition}</Text>
            </View>
          )}

          <View style={styles.priceRow}>
            <Text style={styles.price}>{formatRupees(variant.price)}</Text>
            {variant.mrp > variant.price && (
              <>
                <Text style={styles.mrp}>{formatRupees(variant.mrp)}</Text>
                <View style={styles.offBadge}>
                  <Text style={styles.off}>
                    {t('agriShop.percentOff', { percent: variant.discount })}
                  </Text>
                </View>
              </>
            )}
          </View>
          {variant.mrp > variant.price && (
            <Text style={styles.savings}>
              {t('agriShop.youSave', { amount: formatRupees(variant.mrp - variant.price) })}
            </Text>
          )}
        </View>

        <Section title={t('agriShop.packSize')}>
          <View style={styles.packs}>
            {product.variants.map(v => {
              const selected = v._id === variant._id;
              return (
                <TouchableOpacity
                  key={v._id}
                  activeOpacity={0.85}
                  onPress={() => {
                    setVariantId(v._id);
                    setQuantity(1);
                  }}
                  style={[
                    styles.pack,
                    selected && styles.packSelected,
                    v.stock <= 0 && styles.packEmpty,
                  ]}
                  accessibilityState={{ selected }}
                >
                  {selected && (
                    <View style={styles.packTick}>
                      <Check size={10} color="#FFFFFF" strokeWidth={4} />
                    </View>
                  )}
                  <Text style={[styles.packLabel, selected && styles.packLabelSelected]}>
                    {v.label}
                  </Text>
                  <Text style={styles.packPrice}>
                    {v.stock > 0 ? formatRupees(v.price) : t('agriShop.outOfStock')}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {available && variant.stock <= 5 && (
            <Text style={styles.lowStock}>{t('agriShop.onlyLeft', { count: variant.stock })}</Text>
          )}
        </Section>

        <View style={styles.trustRow}>
          {[
            [Banknote, t('agriShop.codAvailable')],
            [PackageCheck, t('agriShop.perkTracking')],
          ].map(([Icon, label]) => (
            <View key={label} style={styles.trust}>
              <View style={styles.trustIcon}>
                <Icon size={18} color={C.greenDark} strokeWidth={2.3} />
              </View>
              <Text style={styles.trustText}>{label}</Text>
            </View>
          ))}
        </View>

        <View style={styles.seller}>
          <View style={styles.trustIcon}>
            <Store size={18} color={C.greenDark} strokeWidth={2.3} />
          </View>
          <Text style={styles.sellerText}>
            {t('agriShop.soldBy', { name: product.seller.name })}
          </Text>
        </View>

        {!!product.description && (
          <Section title={t('agriShop.about')}>
            <Text style={styles.body}>{product.description}</Text>
          </Section>
        )}

        {product.highlights?.length > 0 && (
          <Section title={t('agriShop.benefits')}>
            {product.highlights.map(line => (
              <View key={line} style={styles.bulletRow}>
                <View style={styles.bullet}>
                  <Check size={11} color={C.greenDark} strokeWidth={3.5} />
                </View>
                <Text style={[styles.body, styles.flex]}>{line}</Text>
              </View>
            ))}
          </Section>
        )}

        {product.suitableCrops?.length > 0 && (
          <Section title={t('agriShop.suitableCrops')}>
            <View style={styles.crops}>
              {product.suitableCrops.map(crop => (
                <View key={crop} style={styles.crop}>
                  <Text style={styles.cropText}>{crop}</Text>
                </View>
              ))}
            </View>
          </Section>
        )}

        {usage.length > 0 && (
          <Section title={t('agriShop.howToUse')}>
            {usage.map(([key, label]) => (
              <View key={key} style={styles.usage}>
                <Text style={styles.usageLabel}>{t(label)}</Text>
                <Text style={styles.body}>{product.usage[key]}</Text>
              </View>
            ))}
          </Section>
        )}

        {state.data.reviews.length > 0 && (
          <Section title={t('agriShop.customerReviews')}>
            {state.data.reviews.map(review => (
              <View key={review._id} style={styles.review}>
                <View style={styles.reviewHead}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>
                      {(review.name || '?').trim().charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.flex}>
                    <Text style={styles.reviewName}>
                      {[review.name, review.district].filter(Boolean).join(' · ')}
                    </Text>
                    <Text style={styles.reviewDate}>
                      {formatDate(review.createdAt, { year: true })}
                    </Text>
                  </View>
                  <Stars rating={review.rating} />
                </View>
                {!!review.comment && <Text style={styles.body}>{review.comment}</Text>}
              </View>
            ))}
          </Section>
        )}

        {state.data.similar.length > 0 && (
          <View style={styles.similar}>
            <Text style={styles.sectionTitle}>{t('agriShop.similar')}</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.similarRow}
            >
              {state.data.similar.map(item => (
                <ProductCard
                  key={item._id}
                  product={item}
                  compact
                  onPress={() =>
                    navigation.push(AGRI_ROUTES.PRODUCT, { productId: item._id })
                  }
                />
              ))}
            </ScrollView>
          </View>
        )}
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 10 }]}>
        {available ? (
          <>
            <View style={styles.quantityRow}>
              <QtyStepper value={count} max={Math.min(variant.stock, 100)} onChange={setQuantity} />
              <View style={styles.amount}>
                <Text style={styles.amountLabel}>{variant.label}</Text>
                <Text style={styles.amountValue}>{formatRupees(variant.price * count)}</Text>
              </View>
            </View>
            <View style={styles.buttons}>
              <MarketButton
                label={t('agriShop.addToCart')}
                variant="outline"
                loading={adding}
                onPress={() => add(false)}
                style={styles.flex}
              />
              <MarketButton
                label={t('agriShop.buyNow')}
                disabled={adding}
                onPress={() => add(true)}
                style={styles.flex}
              />
            </View>
          </>
        ) : (
          <MarketButton label={t('agriShop.outOfStock')} disabled />
        )}
      </View>

      <Toast {...toast.toastProps} bottomOffset={150} />
      <FeedbackModal {...feedback.modalProps} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  flex: { flex: 1 },
  content: { paddingHorizontal: 14, paddingTop: 14, paddingBottom: 30 },
  galleryCard: {
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: C.white,
    ...MARKET_SHADOW,
  },
  gallerySlide: { width: GALLERY_WIDTH, padding: 16 },
  galleryImage: { width: '100%', height: 250, borderRadius: 18 },
  counter: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 3,
    backgroundColor: 'rgba(21,28,43,0.65)',
  },
  counterText: { color: C.white, fontSize: 11, fontWeight: '800' },
  thumbs: { gap: 8, paddingTop: 10 },
  thumb: {
    padding: 4,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: C.border,
    backgroundColor: C.white,
  },
  thumbActive: { borderColor: C.green },
  thumbImage: { width: 46, height: 46, borderRadius: 9 },
  summary: {
    marginTop: 12,
    padding: 16,
    borderRadius: 22,
    backgroundColor: C.white,
    ...MARKET_SHADOW,
  },
  brand: {
    fontSize: 11,
    fontWeight: '900',
    color: C.green,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 3,
  },
  name: { fontSize: 21, lineHeight: 27, fontWeight: '900', color: C.dark },
  stars: { flexDirection: 'row', gap: 1.5 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 8 },
  ratingText: { fontSize: 12.5, fontWeight: '800', color: C.text },
  composition: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: C.lightBlue,
  },
  compositionText: { flexShrink: 1, fontSize: 11.5, fontWeight: '800', color: C.blue },
  priceRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderColor: C.border,
  },
  price: { fontSize: 29, fontWeight: '900', color: C.dark, letterSpacing: -0.5 },
  mrp: {
    fontSize: 14,
    fontWeight: '800',
    color: '#94A3B8',
    textDecorationLine: 'line-through',
  },
  offBadge: {
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: C.orange,
  },
  off: { fontSize: 11.5, fontWeight: '900', color: C.white },
  savings: { marginTop: 4, fontSize: 12.5, fontWeight: '800', color: C.green },
  section: {
    marginTop: 12,
    padding: 16,
    borderRadius: 22,
    backgroundColor: C.white,
    ...MARKET_SHADOW,
  },
  sectionTitle: { fontSize: 16, fontWeight: '900', color: C.dark, marginBottom: 12 },
  packs: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  pack: {
    minWidth: 100,
    borderRadius: 15,
    borderWidth: 1.5,
    borderColor: C.border,
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  packSelected: { borderColor: C.green, backgroundColor: C.lightGreen },
  packEmpty: { opacity: 0.55 },
  packTick: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: C.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  packLabel: { fontSize: 13.5, fontWeight: '900', color: C.dark },
  packLabelSelected: { color: C.greenDark },
  packPrice: { marginTop: 2, fontSize: 11.5, fontWeight: '700', color: C.muted },
  lowStock: { marginTop: 10, fontSize: 12, fontWeight: '800', color: C.orange },
  trustRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  trust: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    padding: 12,
    borderRadius: 18,
    backgroundColor: C.white,
    ...MARKET_SHADOW,
  },
  trustIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: C.lightGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trustText: { flex: 1, fontSize: 11.5, fontWeight: '800', color: C.dark },
  seller: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    marginTop: 10,
    padding: 12,
    borderRadius: 18,
    backgroundColor: C.white,
    ...MARKET_SHADOW,
  },
  sellerText: { flex: 1, fontSize: 12.5, fontWeight: '800', color: C.dark },
  body: { fontSize: 13.5, lineHeight: 21, color: C.text },
  bulletRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, marginBottom: 8 },
  bullet: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: C.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  crops: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  crop: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: C.lightGreen,
  },
  cropText: { fontSize: 12, fontWeight: '800', color: C.greenDark },
  usage: { marginBottom: 10, padding: 12, borderRadius: 14, backgroundColor: C.bg },
  usageLabel: { fontSize: 12, fontWeight: '900', color: C.greenDark, marginBottom: 2 },
  review: { borderTopWidth: 1, borderColor: C.border, paddingVertical: 11, gap: 7 },
  reviewHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: C.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 14, fontWeight: '900', color: C.greenDeep },
  reviewName: { fontSize: 12.5, fontWeight: '900', color: C.dark },
  reviewDate: { marginTop: 1, fontSize: 11, color: C.muted },
  similar: { marginTop: 22 },
  similarRow: { gap: 12, paddingBottom: 6 },
  bottomBar: {
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    backgroundColor: C.white,
    ...MARKET_SHADOW_STRONG,
  },
  quantityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  amount: { flexShrink: 1, alignItems: 'flex-end' },
  amountLabel: { fontSize: 11, fontWeight: '700', color: C.muted },
  amountValue: { fontSize: 20, fontWeight: '900', color: C.dark },
  buttons: { flexDirection: 'row', gap: 10 },
});
