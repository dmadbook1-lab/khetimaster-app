import React, { useCallback, useState } from 'react';
import { Image, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { CircleCheck, Eye, Package, Pause, Pencil, Play, Plus, Trash2 } from 'lucide-react-native';

import {
  deleteDairyProductApi,
  getMyDairyProductsApi,
  updateDairyProductApi,
} from '../../api/dairyApi';
import { fetchMyDairySeller, setDairyShopOpen } from '../../redux/slices/dairySlice';
import { DAIRY_ROUTES } from '../../constants/dairyRoutes';
import {
  dairyErrorText,
  formatDairyPrice,
  formatDairyQuantity,
  toDairyFailure,
} from '../../utils/dairyFormat';
import { formatRupees } from '../../utils/marketFormat';
import useDairyLoad from '../../components/dairy/useDairyLoad';
import { Card, DairyHero, SwitchRow, TopInset } from '../../components/dairy/DairyBits';
import { productImage } from '../../components/dairy/images';
import MarketHeader from '../../components/market/MarketHeader';
import { EmptyState, LoadingState, MarketButton } from '../../components/market/MarketBits';
import HubCard from '../../components/common/HubCard';
import { MARKET_COLORS as C } from '../../components/market/theme';
import FeedbackModal, { useFeedbackModal } from '../../components/common/FeedbackModal';
import VoiceActionButton from '../../components/voice/VoiceActionButton';
import VoiceFlowOverlay from '../../components/voice/VoiceFlowOverlay';
import {
  useDairyProductVoiceFlow,
  useDairyRegisterVoiceFlow,
} from '../../components/voice/flows/useDairyVoiceFlows';

/*
 * "Sell dairy products": invites a new user to register, and is the
 * registered seller's shop.
 */
export default function DairySellerDashboardScreen({ navigation }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const feedback = useFeedbackModal();
  const { seller, sellerStats, sellerLoaded, sellerError, saving } = useSelector(
    state => state.dairy,
  );

  const loadProducts = useCallback(() => getMyDairyProductsApi(), []);
  const products = useDairyLoad(loadProducts);
  const [busyId, setBusyId] = useState(null);
  const [voice, setVoice] = useState(null);

  const addFlow = useDairyProductVoiceFlow(navigation, products.reload);
  const registerFlow = useDairyRegisterVoiceFlow(navigation);

  const refresh = useCallback(() => {
    dispatch(fetchMyDairySeller());
  }, [dispatch]);

  useFocusEffect(useCallback(() => refresh(), [refresh]));

  const change = async (id, request) => {
    setBusyId(id);
    try {
      await request();
      await products.reload();
      refresh();
    } catch (failure) {
      feedback.error(t('dairy.dashboard.updateFailed'), dairyErrorText(toDairyFailure(failure)));
    } finally {
      setBusyId(null);
    }
  };

  const toggleOpen = async isOpen => {
    try {
      await dispatch(setDairyShopOpen(isOpen)).unwrap();
    } catch (failure) {
      feedback.error(t('dairy.dashboard.updateFailed'), dairyErrorText(failure));
    }
  };

  const remove = product =>
    feedback.confirm({
      title: t('dairy.dashboard.removeTitle'),
      message: t('dairy.dashboard.removeText', { name: product.name }),
      confirmLabel: t('common.delete'),
      destructive: true,
      onConfirm: () => change(product._id, () => deleteDairyProductApi(product._id)),
    });

  // one overlay for whichever flow was started; it stays mounted while a
  // registration turns this screen into the dashboard
  const overlay = (
    <>
      <VoiceFlowOverlay
        visible={!!voice}
        flow={voice === 'register' ? registerFlow : addFlow}
        onClose={() => {
          setVoice(null);
          refresh();
        }}
      />
      <FeedbackModal {...feedback.modalProps} />
    </>
  );

  if (!sellerLoaded) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
        <MarketHeader title={t('dairy.home.myShop')} onBack={() => navigation.goBack()} />
        {sellerError ? (
          <EmptyState
            title={t('dairy.loadFailed')}
            message={dairyErrorText(sellerError)}
            actionLabel={t('dairy.tryAgain')}
            onAction={refresh}
          />
        ) : (
          <LoadingState />
        )}
      </SafeAreaView>
    );
  }

  if (!seller) {
    return (
      <SafeAreaView style={styles.container} edges={['left', 'right']}>
        <TopInset />
        <ScrollView contentContainerStyle={styles.scroll}>
          <DairyHero
            title={t('dairy.join.title')}
            subtitle={t('dairy.join.subtitle')}
            onBack={() => navigation.goBack()}
          />
          <View style={styles.body}>
            <Card>
              {['one', 'two', 'three'].map(key => (
                <View key={key} style={styles.point}>
                  <CircleCheck size={18} color={C.green} />
                  <Text style={styles.pointText}>{t(`dairy.join.${key}`)}</Text>
                </View>
              ))}
            </Card>
            <MarketButton
              label={t('dairy.join.register')}
              onPress={() => navigation.navigate(DAIRY_ROUTES.SELLER_REGISTER)}
              style={styles.spaced}
            />
            <VoiceActionButton
              label={t('voiceFlow.button.dairyRegister')}
              onPress={() => setVoice('register')}
            />
          </View>
        </ScrollView>
        {overlay}
      </SafeAreaView>
    );
  }

  const suspended = seller.status === 'SUSPENDED';
  const stats = sellerStats || {};

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right']}>
      <TopInset />
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={false}
            onRefresh={() => {
              refresh();
              products.reload();
            }}
            colors={[C.green]}
          />
        }
      >
        <DairyHero title={seller.businessName} onBack={() => navigation.goBack()}>
          <View style={styles.stats}>
            {[
              ['newOrders', stats.newOrders || 0],
              ['openOrders', stats.openOrders || 0],
              ['earnings', formatRupees(stats.earnings || 0)],
            ].map(([key, value]) => (
              <View key={key} style={styles.stat}>
                <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
                <Text style={styles.statLabel}>{t(`dairy.dashboard.${key}`)}</Text>
              </View>
            ))}
          </View>
        </DairyHero>

        <View style={styles.body}>
          {suspended ? (
            <Text style={styles.suspended}>{t('dairy.errors.suspended')}</Text>
          ) : (
            <SwitchRow
              label={t(seller.isOpen ? 'dairy.dashboard.open' : 'dairy.dashboard.closed')}
              description={t('dairy.dashboard.openHint')}
              value={seller.isOpen}
              disabled={saving}
              onValueChange={toggleOpen}
            />
          )}

          <View style={styles.hub}>
            <HubCard
              wide
              theme="blue"
              icon={Package}
              title={t('dairy.orders.received')}
              badge={stats.newOrders}
              onPress={() => navigation.navigate(DAIRY_ROUTES.ORDERS, { role: 'selling' })}
            />
          </View>

          <View style={styles.row}>
            <MarketButton
              variant="outline"
              label={t('dairy.dashboard.editShop')}
              icon={<Pencil size={16} color={C.green} />}
              disabled={suspended}
              onPress={() => navigation.navigate(DAIRY_ROUTES.SELLER_REGISTER)}
              style={styles.flex}
            />
            <MarketButton
              variant="outline"
              label={t('dairy.dashboard.viewShop')}
              icon={<Eye size={16} color={C.green} />}
              disabled={suspended}
              onPress={() => navigation.navigate(DAIRY_ROUTES.SHOP, { sellerId: seller._id })}
              style={styles.flex}
            />
          </View>

          {!suspended && (
            <>
              <MarketButton
                label={t('dairy.dashboard.addProduct')}
                icon={<Plus size={18} color={C.white} />}
                onPress={() => navigation.navigate(DAIRY_ROUTES.PRODUCT_FORM)}
                style={styles.spaced}
              />
              <VoiceActionButton label={t('voiceFlow.button.dairyAdd')} onPress={() => setVoice('add')} />
            </>
          )}

          <Text style={styles.section}>{t('dairy.dashboard.myProducts')}</Text>

          {products.error ? (
            <EmptyState
              title={t('dairy.loadFailed')}
              message={dairyErrorText(products.error)}
              actionLabel={t('dairy.tryAgain')}
              onAction={products.reload}
            />
          ) : !products.data ? (
            <LoadingState />
          ) : !products.data.products.length ? (
            <Text style={styles.empty}>{t('dairy.dashboard.noProducts')}</Text>
          ) : (
            products.data.products.map(product => (
              <Card key={product._id}>
                <View style={styles.product}>
                  <Image source={productImage(product.category, product.images[0])} style={styles.image} />
                  <View style={styles.flex}>
                    <Text style={styles.name} numberOfLines={2}>{product.name}</Text>
                    <Text style={styles.price}>{formatDairyPrice(product)}</Text>
                    <Text style={[styles.meta, product.stock <= 0 && styles.alert]}>
                      {product.stock > 0
                        ? t('dairy.left', { quantity: formatDairyQuantity(product.stock, product.unit) })
                        : t('dairy.outOfStock')}
                    </Text>
                    {product.status === 'PAUSED' && (
                      <Text style={styles.alert}>{t('dairy.dashboard.hidden')}</Text>
                    )}
                  </View>
                </View>
                {!suspended && (
                  <View style={styles.actions}>
                    {[
                      {
                        key: 'edit',
                        Icon: Pencil,
                        label: t('dairy.dashboard.edit'),
                        press: () => navigation.navigate(DAIRY_ROUTES.PRODUCT_FORM, { product }),
                      },
                      {
                        key: 'pause',
                        Icon: product.status === 'ACTIVE' ? Pause : Play,
                        label: t(product.status === 'ACTIVE' ? 'dairy.dashboard.hide' : 'dairy.dashboard.show'),
                        press: () =>
                          change(product._id, () =>
                            updateDairyProductApi(product._id, {
                              status: product.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE',
                            }),
                          ),
                      },
                      { key: 'delete', Icon: Trash2, label: t('common.delete'), press: () => remove(product) },
                    ].map(({ key, Icon, label, press }) => (
                      <TouchableOpacity
                        key={key}
                        accessibilityRole="button"
                        disabled={busyId === product._id}
                        style={[styles.action, busyId === product._id && styles.dim]}
                        onPress={press}
                      >
                        <Icon size={15} color={key === 'delete' ? C.red : C.green} />
                        <Text style={[styles.actionText, key === 'delete' && styles.alert]}>{label}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </Card>
            ))
          )}
        </View>
      </ScrollView>
      {overlay}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  flex: { flex: 1 },
  scroll: { paddingBottom: 40 },
  body: { paddingHorizontal: 16 },
  stats: { flexDirection: 'row', gap: 10, marginTop: 14 },
  stat: { flex: 1, padding: 10, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.13)' },
  statValue: { color: C.white, fontSize: 19, fontWeight: '900' },
  statLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 10.5, fontWeight: '700', marginTop: 2 },
  point: { flexDirection: 'row', gap: 10, paddingVertical: 7 },
  pointText: { flex: 1, fontSize: 13, lineHeight: 19, color: C.text, fontWeight: '700' },
  suspended: { marginTop: 14, padding: 12, borderRadius: 12, backgroundColor: C.lightRed, color: C.red, fontWeight: '800' },
  hub: { flexDirection: 'row', marginTop: 14 },
  row: { flexDirection: 'row', gap: 10, marginTop: 12 },
  spaced: { marginTop: 16 },
  section: { fontSize: 18, fontWeight: '900', color: C.dark, marginTop: 22 },
  empty: { marginTop: 10, fontSize: 12.5, color: C.muted, fontWeight: '600' },
  product: { flexDirection: 'row', gap: 12 },
  image: { width: 72, height: 72, borderRadius: 14 },
  name: { fontSize: 14, fontWeight: '900', color: C.dark },
  price: { fontSize: 14, fontWeight: '900', color: C.green, marginTop: 4 },
  meta: { fontSize: 11.5, color: C.muted, fontWeight: '700', marginTop: 2 },
  alert: { color: C.red, fontSize: 11.5, fontWeight: '800' },
  actions: { flexDirection: 'row', gap: 8, marginTop: 12 },
  action: {
    flex: 1,
    minHeight: 40,
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
  },
  actionText: { fontSize: 12, fontWeight: '800', color: C.green },
  dim: { opacity: 0.4 },
});
