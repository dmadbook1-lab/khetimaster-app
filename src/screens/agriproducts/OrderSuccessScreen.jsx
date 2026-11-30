import React, { useEffect } from 'react';
import {
  BackHandler,
  Image,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronRight, CircleCheck } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { MarketButton } from '../../components/market/MarketBits';
import { MARKET_COLORS as C, MARKET_SHADOW } from '../../components/market/theme';
import { AGRI_ROUTES } from '../../constants/agriRoutes';
import { formatRupees } from '../../utils/marketFormat';

export default function OrderSuccessScreen({ navigation, route }) {
  const { t } = useTranslation();
  const orders = route?.params?.orders || [];
  const total = route?.params?.total || 0;

  // back goes to the shop, never to checkout again
  const goShopping = () => navigation.popTo(AGRI_ROUTES.HOME);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      navigation.popTo(AGRI_ROUTES.HOME);
      return true;
    });
    return () => subscription.remove();
  }, [navigation]);

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar barStyle="dark-content" backgroundColor={C.bg} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <Image
            source={require('../../assets/shop/hero-organic.jpg')}
            style={styles.heroImage}
            resizeMode="cover"
          />
        </View>
        <View style={styles.icon}>
          <CircleCheck size={42} color={C.white} />
        </View>
        <Text style={styles.title}>{t('agriShop.orderPlaced')}</Text>
        <Text style={styles.message}>
          {t('agriShop.keepCashReady', { amount: formatRupees(total) })}
        </Text>

        {orders.map(order => (
          <TouchableOpacity
            key={order._id}
            activeOpacity={0.85}
            style={styles.card}
            onPress={() =>
              navigation.navigate(AGRI_ROUTES.ORDER_DETAILS, { orderId: order._id })
            }
          >
            <View style={styles.flex}>
              <Text style={styles.number}>
                {t('agriShop.orderNumber', { number: order.orderNumber })}
              </Text>
              <Text style={styles.meta} numberOfLines={2}>
                {order.items.map(i => `${i.name} × ${i.quantity}`).join(', ')}
              </Text>
              <Text style={styles.meta}>
                {t('agriShop.soldBy', { name: order.partnerName })} · {formatRupees(order.total)}
              </Text>
            </View>
            <ChevronRight size={18} color={C.muted} />
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.actions}>
        <MarketButton
          label={t('agriShop.trackOrders')}
          onPress={() => navigation.replace(AGRI_ROUTES.ORDERS)}
        />
        <MarketButton label={t('agriShop.keepShopping')} variant="outline" onPress={goShopping} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  flex: { flex: 1 },
  content: { padding: 20, gap: 12 },
  hero: { height: 190, borderRadius: 24, overflow: 'hidden', ...MARKET_SHADOW },
  heroImage: { width: '100%', height: '100%' },
  icon: {
    alignSelf: 'center',
    width: 76,
    height: 76,
    marginTop: -50,
    borderRadius: 38,
    borderWidth: 6,
    borderColor: C.bg,
    backgroundColor: C.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { textAlign: 'center', fontSize: 23, fontWeight: '900', color: C.dark },
  message: {
    textAlign: 'center',
    fontSize: 13.5,
    lineHeight: 20,
    color: C.text,
    marginBottom: 8,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 18,
    backgroundColor: C.white,
    ...MARKET_SHADOW,
  },
  number: { fontSize: 14, fontWeight: '900', color: C.dark },
  meta: { marginTop: 3, fontSize: 12, fontWeight: '700', color: C.muted },
  actions: { paddingHorizontal: 20, paddingBottom: 14, gap: 10 },
});
