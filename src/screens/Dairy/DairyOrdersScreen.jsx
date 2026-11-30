import React, { useCallback, useState } from 'react';
import { FlatList, Image, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Package } from 'lucide-react-native';

import { getDairyOrdersApi } from '../../api/dairyApi';
import { DAIRY_ROUTES } from '../../constants/dairyRoutes';
import { dairyErrorText, formatDairyQuantity, orderStatusMeta } from '../../utils/dairyFormat';
import { formatDate, formatRupees } from '../../utils/marketFormat';
import useDairyLoad from '../../components/dairy/useDairyLoad';
import { productImage } from '../../components/dairy/images';
import MarketHeader from '../../components/market/MarketHeader';
import { EmptyState, LoadingState, SegmentTabs, StatusPill } from '../../components/market/MarketBits';
import { MARKET_COLORS as C, MARKET_SHADOW } from '../../components/market/theme';

/*
 * role: buying (orders I placed) | selling (orders for my dairy)
 */
export default function DairyOrdersScreen({ navigation, route }) {
  const { t } = useTranslation();
  const role = route?.params?.role === 'selling' ? 'selling' : 'buying';
  const [tab, setTab] = useState('active');
  const [limit, setLimit] = useState(20);

  const load = useCallback(
    async () => ({ ...(await getDairyOrdersApi({ role, status: tab, limit })), tab }),
    [role, tab, limit],
  );
  const { data, error, loading, reload } = useDairyLoad(load);
  const orders = data?.tab === tab ? data.orders : [];

  const renderItem = ({ item }) => {
    const [first] = item.items;

    return (
      <TouchableOpacity
        accessibilityRole="button"
        activeOpacity={0.88}
        style={[styles.card, role === 'selling' && item.status === 'PENDING' && styles.newCard]}
        onPress={() => navigation.navigate(DAIRY_ROUTES.ORDER, { orderId: item._id })}
      >
        <Image source={productImage(first.category, first.image)} style={styles.image} />
        <View style={styles.flex}>
          <View style={styles.row}>
            <StatusPill meta={orderStatusMeta(item)} />
            <Text style={styles.meta}>{formatDate(item.createdAt)}</Text>
          </View>
          <Text style={styles.title} numberOfLines={1}>
            {role === 'selling' ? item.deliveryAddress.fullName : item.seller?.businessName}
          </Text>
          <Text style={styles.meta} numberOfLines={2}>
            {item.items
              .map(line => `${line.name} (${formatDairyQuantity(line.quantity, line.unit, line.packSize)})`)
              .join(', ')}
          </Text>
          <View style={styles.row}>
            <Text style={styles.total}>{formatRupees(item.total)}</Text>
            <Text style={styles.meta}>{t(`dairy.fulfilment.${item.fulfilment}`)}</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <MarketHeader
        title={t(role === 'selling' ? 'dairy.orders.received' : 'dairy.orders.mine')}
        onBack={() => navigation.goBack()}
      />
      <View style={styles.tabs}>
        <SegmentTabs
          value={tab}
          onChange={value => {
            setTab(value);
            setLimit(20);
          }}
          options={[
            { key: 'active', label: t('dairy.orders.active') },
            { key: 'past', label: t('dairy.orders.past') },
          ]}
        />
      </View>
      <FlatList
        data={orders}
        keyExtractor={item => item._id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={false} onRefresh={reload} colors={[C.green]} />}
        onEndReached={() => {
          if (!loading && data?.total > limit && limit < 50) setLimit(50);
        }}
        ListEmptyComponent={
          loading ? (
            <LoadingState />
          ) : error ? (
            <EmptyState
              title={t('dairy.loadFailed')}
              message={dairyErrorText(error)}
              actionLabel={t('dairy.tryAgain')}
              onAction={reload}
            />
          ) : (
            <EmptyState
              icon={<Package size={30} color={C.green} />}
              title={t('dairy.orders.empty')}
            />
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  flex: { flex: 1 },
  tabs: { paddingHorizontal: 16, paddingTop: 12 },
  list: { padding: 16, paddingBottom: 40 },
  card: {
    flexDirection: 'row',
    gap: 12,
    padding: 12,
    marginBottom: 12,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: 'transparent',
    backgroundColor: C.white,
    ...MARKET_SHADOW,
  },
  newCard: { borderColor: '#F3D58A' },
  image: { width: 72, height: 72, borderRadius: 14 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  title: { fontSize: 14, fontWeight: '900', color: C.dark, marginTop: 6 },
  meta: { fontSize: 11.5, color: C.muted, fontWeight: '600', marginTop: 2 },
  total: { fontSize: 14, fontWeight: '900', color: C.green, marginTop: 4 },
});
