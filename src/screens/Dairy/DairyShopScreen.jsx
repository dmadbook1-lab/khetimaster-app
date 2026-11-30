import React, { useCallback } from 'react';
import { Dimensions, Image, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Star } from 'lucide-react-native';

import { getDairyShopApi } from '../../api/dairyApi';
import { DAIRY_ROUTES } from '../../constants/dairyRoutes';
import {
  dairyErrorText,
  milkTypeLabel,
  sellerTypeLabel,
  shopPlace,
} from '../../utils/dairyFormat';
import { formatDate, formatRupees } from '../../utils/marketFormat';
import useDairyLoad from '../../components/dairy/useDairyLoad';
import { Card, ProductCard, Rating } from '../../components/dairy/DairyBits';
import MarketHeader from '../../components/market/MarketHeader';
import { EmptyState, InfoRow, LoadingState } from '../../components/market/MarketBits';
import { MARKET_COLORS as C } from '../../components/market/theme';

const CARD_WIDTH = (Dimensions.get('window').width - 32 - 12) / 2;

export default function DairyShopScreen({ navigation, route }) {
  const { t } = useTranslation();
  const { sellerId } = route.params;
  const load = useCallback(() => getDairyShopApi(sellerId), [sellerId]);
  const { data, error, loading, reload } = useDairyLoad(load);
  const seller = data?.seller;

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <MarketHeader
        title={seller?.businessName || t('dairy.shop.title')}
        onBack={() => navigation.goBack()}
      />
      {!seller ? (
        error ? (
          <EmptyState
            title={t('dairy.loadFailed')}
            message={dairyErrorText(error)}
            actionLabel={t('dairy.tryAgain')}
            onAction={reload}
          />
        ) : (
          <LoadingState />
        )
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl refreshing={loading} onRefresh={reload} colors={[C.green]} />
          }
        >
          {!!seller.photo && <Image source={{ uri: seller.photo }} style={styles.photo} />}
          {!seller.isOpen && <Text style={styles.closed}>{t('dairy.shopClosed')}</Text>}
          <Card>
            <Text style={styles.name}>{seller.businessName}</Text>
            <Rating seller={seller} />
            {!!seller.description && <Text style={styles.text}>{seller.description}</Text>}
            <InfoRow label={t('dairy.fields.owner')} value={seller.ownerName} />
            <InfoRow label={t('dairy.fields.sellerType')} value={sellerTypeLabel(seller.sellerType)} />
            <InfoRow label={t('dairy.fields.location')} value={shopPlace(seller)} />
            <InfoRow
              label={t('dairy.fields.milkSources')}
              value={seller.milkSources?.map(milkTypeLabel).join(', ')}
            />
            <InfoRow
              label={t('dairy.fields.fssai')}
              value={
                seller.fssaiNumber
                  ? t('dairy.shop.fssaiAsStated', { number: seller.fssaiNumber })
                  : null
              }
            />
            <InfoRow label={t('dairy.fields.completedOrders')} value={seller.completedOrders} />
            <InfoRow
              label={t('dairy.homeDelivery')}
              value={
                !seller.deliveryAvailable
                  ? t('dairy.no')
                  : seller.deliveryFee
                  ? formatRupees(seller.deliveryFee)
                  : t('dairy.free')
              }
            />
            <InfoRow
              label={t('dairy.fields.freeDeliveryAbove')}
              value={
                seller.deliveryAvailable && seller.freeDeliveryAbove
                  ? formatRupees(seller.freeDeliveryAbove)
                  : null
              }
            />
            <InfoRow
              label={t('dairy.fields.deliveryAreas')}
              value={seller.deliveryAvailable ? seller.deliveryAreas : null}
            />
            <InfoRow
              label={t('dairy.fields.minOrderAmount')}
              value={seller.minOrderAmount ? formatRupees(seller.minOrderAmount) : null}
            />
          </Card>

          <Text style={styles.section}>{t('dairy.shop.products')}</Text>
          {data.products.length ? (
            <View style={styles.grid}>
              {data.products.map(product => (
                <ProductCard
                  key={product._id}
                  product={{ ...product, seller }}
                  width={CARD_WIDTH}
                  onPress={() =>
                    navigation.navigate(DAIRY_ROUTES.PRODUCT, { productId: product._id })
                  }
                />
              ))}
            </View>
          ) : (
            <Text style={styles.text}>{t('dairy.shop.noProducts')}</Text>
          )}

          <Text style={styles.section}>{t('dairy.shop.reviews')}</Text>
          {!data.reviews.length && <Text style={styles.text}>{t('dairy.shop.noReviews')}</Text>}
          {data.reviews.map((review, index) => (
            <Card key={`${review.createdAt}-${index}`}>
              <View style={styles.stars}>
                {[1, 2, 3, 4, 5].map(value => (
                  <Star
                    key={value}
                    size={14}
                    color={C.gold}
                    fill={value <= review.rating ? C.gold : 'transparent'}
                  />
                ))}
              </View>
              {!!review.comment && <Text style={styles.text}>{review.comment}</Text>}
              <Text style={styles.meta}>
                {[review.buyer?.fullName, formatDate(review.createdAt)].filter(Boolean).join(' · ')}
              </Text>
            </Card>
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  content: { padding: 16, paddingBottom: 40 },
  photo: { width: '100%', height: 180, borderRadius: 20 },
  closed: {
    marginTop: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: C.lightRed,
    color: C.red,
    fontWeight: '800',
    textAlign: 'center',
  },
  name: { fontSize: 19, fontWeight: '900', color: C.dark },
  text: { fontSize: 12.5, lineHeight: 19, color: C.text, fontWeight: '600', marginTop: 8 },
  section: { fontSize: 18, fontWeight: '900', color: C.dark, marginTop: 22, marginBottom: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  stars: { flexDirection: 'row', gap: 2 },
  meta: { marginTop: 6, fontSize: 11, color: C.muted, fontWeight: '600' },
});
