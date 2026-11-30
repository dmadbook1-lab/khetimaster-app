import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { LayoutGrid, Package, PackageSearch, Search, Store, X } from 'lucide-react-native';

import { useLocation } from '../../context/LocationContext';
import { getDairyProductsApi } from '../../api/dairyApi';
import { fetchDairyCart, fetchMyDairySeller } from '../../redux/slices/dairySlice';
import { DAIRY_ROUTES } from '../../constants/dairyRoutes';
import { DAIRY_CATEGORY_KEYS } from '../../utils/dairyData';
import { categoryLabel, dairyErrorText, toDairyFailure } from '../../utils/dairyFormat';
import { CartButton, DairyHero, ProductCard, TopInset } from '../../components/dairy/DairyBits';
import { CATEGORY_IMAGES } from '../../components/dairy/images';
import HubCard from '../../components/common/HubCard';
import { SortButton, ToggleChip } from '../../components/common/FilterControls';
import { EmptyState, LoadingState } from '../../components/market/MarketBits';
import { MARKET_COLORS as C, MARKET_SHADOW } from '../../components/market/theme';
import VoiceActionButton from '../../components/voice/VoiceActionButton';
import VoiceFlowOverlay from '../../components/voice/VoiceFlowOverlay';
import { useDairyBuyVoiceFlow } from '../../components/voice/flows/useDairyVoiceFlows';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 32 - 12) / 2;
const TILE_WIDTH = (width - 32 - 4 * 8) / 5;

const SORTS = [
  { key: 'newest', label: 'dairy.sort.newest' },
  { key: 'price_asc', label: 'dairy.sort.priceLow' },
  { key: 'price_desc', label: 'dairy.sort.priceHigh' },
];

const EMPTY = { products: [], page: 1, pages: 1, total: 0 };

function CategoryTile({ image, icon, label, selected, onPress }) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityState={{ selected }}
      activeOpacity={0.85}
      style={styles.tile}
      onPress={onPress}
    >
      <View style={[styles.tileImageBox, selected && styles.tileOn]}>
        {image ? <Image source={image} style={styles.tileImage} /> : icon}
      </View>
      <Text style={[styles.tileText, selected && styles.tileTextOn]} numberOfLines={2}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

export default function DairyHomeScreen({ navigation, route }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { location } = useLocation();
  const district = location?.district || '';

  const { cart, seller, sellerStats } = useSelector(state => state.dairy);

  const [voiceOpen, setVoiceOpen] = useState(false);
  const voiceFlow = useDairyBuyVoiceFlow(navigation);

  const [category, setCategory] = useState(route?.params?.category || '');
  const [searchText, setSearchText] = useState('');
  const [search, setSearch] = useState('');
  const [sortIndex, setSortIndex] = useState(0);
  const [nearMe, setNearMe] = useState(false);
  const [deliveryOnly, setDeliveryOnly] = useState(false);

  const [result, setResult] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  // only the newest request may update the list
  const latest = useRef(0);

  // the voice assistant and AI Guru open the shop on one category
  const startCategory = route?.params?.category;
  useEffect(() => {
    if (startCategory) setCategory(startCategory);
  }, [startCategory]);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchText.trim()), 400);
    return () => clearTimeout(timer);
  }, [searchText]);

  const sort = SORTS[sortIndex];

  const load = useCallback(
    async (page = 1) => {
      const request = ++latest.current;
      const first = page === 1;
      (first ? setLoading : setLoadingMore)(true);
      if (first) setError(null);

      try {
        const data = await getDairyProductsApi({
          category,
          search,
          sort: sort.key,
          district: nearMe ? district : '',
          delivery: deliveryOnly ? 'true' : '',
          page,
        });

        if (request !== latest.current) return;

        setResult(previous => {
          if (first) return data;
          const known = new Set(previous.products.map(item => item._id));
          return {
            ...data,
            products: [...previous.products, ...data.products.filter(item => !known.has(item._id))],
          };
        });
      } catch (failure) {
        if (request === latest.current && first) {
          setResult(EMPTY);
          setError(toDairyFailure(failure));
        }
      } finally {
        if (request === latest.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [category, search, sort.key, nearMe, district, deliveryOnly],
  );

  useFocusEffect(
    useCallback(() => {
      load(1);
      dispatch(fetchDairyCart());
      dispatch(fetchMyDairySeller());
    }, [load, dispatch]),
  );

  const loadMore = () => {
    if (!loading && !loadingMore && result.page < result.pages) load(result.page + 1);
  };

  const header = (
    <View>
      <DairyHero
        title={t('dairy.home.title')}
        subtitle={t('dairy.home.subtitle')}
        onBack={() => navigation.goBack()}
        right={
          <CartButton
            count={cart.itemCount}
            onPress={() => navigation.navigate(DAIRY_ROUTES.CART)}
          />
        }
      />

      <View style={styles.section}>
        <View style={styles.searchBox}>
          <Search size={19} color={C.green} />
          <TextInput
            value={searchText}
            onChangeText={setSearchText}
            placeholder={t('dairy.home.search')}
            placeholderTextColor={C.placeholder}
            style={styles.searchInput}
            returnKeyType="search"
          />
          {!!searchText && (
            <TouchableOpacity hitSlop={10} onPress={() => setSearchText('')}>
              <X size={17} color={C.muted} />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.hubGrid}>
          <HubCard
            wide
            theme="amber"
            icon={Store}
            title={seller ? t('dairy.home.myShop') : t('dairy.home.becomeSeller')}
            text={seller ? seller.businessName : t('dairy.home.becomeSellerText')}
            badge={sellerStats?.newOrders}
            onPress={() => navigation.navigate(DAIRY_ROUTES.SELLER_DASHBOARD)}
          />
          <HubCard
            wide
            theme="blue"
            icon={Package}
            title={t('dairy.home.myOrders')}
            onPress={() => navigation.navigate(DAIRY_ROUTES.ORDERS, { role: 'buying' })}
          />
        </View>

        <VoiceActionButton
          label={t('voiceFlow.button.dairyBuy')}
          onPress={() => setVoiceOpen(true)}
        />

        <Text style={styles.sectionTitle}>{t('dairy.home.shopByCategory')}</Text>
        <View style={styles.tiles}>
          <CategoryTile
            icon={<LayoutGrid size={24} color={C.green} />}
            label={t('dairy.all')}
            selected={!category}
            onPress={() => setCategory('')}
          />
          {DAIRY_CATEGORY_KEYS.map(key => (
            <CategoryTile
              key={key}
              image={CATEGORY_IMAGES[key]}
              label={categoryLabel(key)}
              selected={category === key}
              onPress={() => setCategory(category === key ? '' : key)}
            />
          ))}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filters}
        >
          {!!district && (
            <ToggleChip
              label={t('dairy.home.near', { district })}
              active={nearMe}
              onPress={() => setNearMe(value => !value)}
            />
          )}
          <ToggleChip
            label={t('dairy.homeDelivery')}
            active={deliveryOnly}
            onPress={() => setDeliveryOnly(value => !value)}
          />
          <SortButton
            label={t(sort.label)}
            onPress={() => setSortIndex(index => (index + 1) % SORTS.length)}
          />
        </ScrollView>

        <Text style={styles.sectionTitle}>
          {category ? categoryLabel(category) : t('dairy.home.fresh')}
        </Text>
        {!loading && !error && (
          <Text style={styles.count}>{t('dairy.home.found', { total: result.total })}</Text>
        )}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right']}>
      <TopInset />
      <FlatList
        data={result.products}
        keyExtractor={item => item._id}
        numColumns={2}
        columnWrapperStyle={styles.columns}
        ListHeaderComponent={header}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        onEndReached={loadMore}
        onEndReachedThreshold={0.4}
        refreshControl={
          <RefreshControl refreshing={false} onRefresh={() => load(1)} colors={[C.green]} />
        }
        renderItem={({ item }) => (
          <ProductCard
            product={item}
            width={CARD_WIDTH}
            onPress={() => navigation.navigate(DAIRY_ROUTES.PRODUCT, { productId: item._id })}
          />
        )}
        ListEmptyComponent={
          loading ? (
            <LoadingState />
          ) : error ? (
            <EmptyState
              icon={<PackageSearch size={30} color={C.green} />}
              title={t('dairy.loadFailed')}
              message={dairyErrorText(error)}
              actionLabel={t('dairy.tryAgain')}
              onAction={() => load(1)}
            />
          ) : (
            <EmptyState
              icon={<PackageSearch size={30} color={C.green} />}
              title={t('dairy.home.emptyTitle')}
              message={t('dairy.home.emptyText')}
            />
          )
        }
        ListFooterComponent={loadingMore ? <LoadingState /> : null}
      />

      <VoiceFlowOverlay visible={voiceOpen} flow={voiceFlow} onClose={() => setVoiceOpen(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  list: { paddingBottom: 40 },
  columns: { justifyContent: 'space-between', paddingHorizontal: 16 },
  section: { paddingHorizontal: 16 },
  searchBox: {
    marginTop: 16,
    height: 52,
    borderRadius: 18,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 10,
    ...MARKET_SHADOW,
  },
  searchInput: { flex: 1, fontSize: 14, color: C.dark, paddingVertical: 0, fontWeight: '600' },
  hubGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 16 },
  sectionTitle: { marginTop: 22, fontSize: 18, fontWeight: '900', color: C.dark },
  count: { marginTop: 2, marginBottom: 12, fontSize: 11.5, fontWeight: '700', color: C.muted },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 8, rowGap: 12, marginTop: 12 },
  tile: { width: TILE_WIDTH, alignItems: 'center' },
  tileImageBox: {
    width: TILE_WIDTH,
    height: TILE_WIDTH,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: C.white,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    ...MARKET_SHADOW,
  },
  tileOn: { borderColor: C.green },
  tileImage: { width: '100%', height: '100%' },
  tileText: { marginTop: 5, fontSize: 10.5, fontWeight: '700', color: C.text, textAlign: 'center' },
  tileTextOn: { color: C.green, fontWeight: '900' },
  filters: { gap: 8, marginTop: 16, paddingVertical: 2 },
});
