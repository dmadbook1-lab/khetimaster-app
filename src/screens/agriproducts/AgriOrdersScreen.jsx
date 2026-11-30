import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { ClipboardList } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { ProductImage, ShopHeader } from '../../components/agriproducts/agriUi';
import OrderStatusPill from '../../components/agriproducts/OrderStatusPill';
import { EmptyState, LoadingState, SegmentTabs } from '../../components/market/MarketBits';
import { MARKET_COLORS as C, MARKET_SHADOW } from '../../components/market/theme';
import { getAgriOrdersApi } from '../../api/agriApi';
import { agriError } from '../../redux/slices/agriCartSlice';
import { AGRI_ROUTES } from '../../constants/agriRoutes';
import { formatRupees } from '../../utils/marketFormat';
import { formatDate } from '../../utils/dateFormat';

export default function AgriOrdersScreen({ navigation }) {
  const { t } = useTranslation();
  const [tab, setTab] = useState('all');
  const [state, setState] = useState({
    orders: [],
    page: 1,
    totalPages: 0,
    loading: true,
    more: false,
    error: null,
  });
  const requestId = useRef(0);

  const load = useCallback(
    async (page = 1) => {
      const id = ++requestId.current;
      setState(s => ({ ...s, loading: page === 1, more: page > 1, error: null }));
      try {
        const result = await getAgriOrdersApi({ status: tab, page, limit: 20 });
        if (id !== requestId.current) return;
        setState(s => ({
          orders: page === 1 ? result.data : [...s.orders, ...result.data],
          page,
          totalPages: result.pagination.totalPages,
          loading: false,
          more: false,
          error: null,
        }));
      } catch (error) {
        if (id !== requestId.current) return;
        setState(s => ({ ...s, loading: false, more: false, error: agriError(error) }));
      }
    },
    [tab],
  );

  useFocusEffect(
    useCallback(() => {
      load(1);
    }, [load]),
  );

  return (
    <View style={styles.screen}>
      <ShopHeader
        navigation={navigation}
        title={t('agriShop.myOrders')}
        labels={{ back: t('common.back') }}
      />
      <View style={styles.tabs}>
        <SegmentTabs
          options={[
            { key: 'all', label: t('agriShop.all') },
            { key: 'active', label: t('agriShop.activeOrders') },
          ]}
          value={tab}
          onChange={setTab}
        />
      </View>

      {state.loading ? (
        <LoadingState />
      ) : (
        <FlatList
          data={state.orders}
          keyExtractor={order => order._id}
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={false}
              onRefresh={() => load(1)}
              colors={[C.green]}
              tintColor={C.green}
            />
          }
          onEndReachedThreshold={0.4}
          onEndReached={() => {
            if (!state.more && !state.error && state.page < state.totalPages) {
              load(state.page + 1);
            }
          }}
          ListFooterComponent={state.more ? <ActivityIndicator color={C.green} /> : null}
          ListEmptyComponent={
            state.error ? (
              <EmptyState
                title={t('agriShop.couldNotLoad')}
                message={state.error}
                actionLabel={t('agriShop.tryAgain')}
                onAction={() => load(1)}
              />
            ) : (
              <EmptyState
                icon={<ClipboardList size={30} color={C.green} />}
                title={t('agriShop.noOrders')}
                message={t('agriShop.noOrdersMessage')}
                actionLabel={t('agriShop.browseProducts')}
                onAction={() => navigation.navigate(AGRI_ROUTES.HOME)}
              />
            )
          }
          renderItem={({ item: order }) => (
            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.card}
              onPress={() =>
                navigation.navigate(AGRI_ROUTES.ORDER_DETAILS, { orderId: order._id })
              }
            >
              <ProductImage uri={order.items[0]?.image} style={styles.image} iconSize={22} />
              <View style={styles.flex}>
                <Text style={styles.name} numberOfLines={2}>
                  {order.items.map(i => `${i.name} × ${i.quantity}`).join(', ')}
                </Text>
                <Text style={styles.meta}>
                  {formatDate(order.createdAt, { year: true })} · {formatRupees(order.total)}
                </Text>
                <OrderStatusPill status={order.status} />
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  flex: { flex: 1 },
  tabs: { paddingHorizontal: 14, paddingTop: 12 },
  content: { padding: 14, gap: 12, paddingBottom: 30 },
  card: {
    flexDirection: 'row',
    gap: 12,
    padding: 12,
    borderRadius: 18,
    backgroundColor: C.white,
    ...MARKET_SHADOW,
  },
  image: { width: 64, height: 64, borderRadius: 12 },
  name: { fontSize: 13.5, fontWeight: '900', color: C.dark },
  meta: { marginTop: 3, marginBottom: 7, fontSize: 12, fontWeight: '700', color: C.muted },
});
