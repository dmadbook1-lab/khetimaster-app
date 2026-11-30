import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Bookmark,
  Handshake,
  LayoutGrid,
  PackageSearch,
  Plus,
  Search,
  ShieldCheck,
  Store,
  Wallet,
  X,
} from 'lucide-react-native';
import { useDispatch, useSelector } from 'react-redux';

import { useLocation } from '../../context/LocationContext';
import MarketHero, {
  GlassButton,
  TopInset,
} from '../../components/market/MarketHero';
import ListingGridCard from '../../components/market/ListingGridCard';
import {
  ChipRow,
  EmptyState,
  LoadingState,
} from '../../components/market/MarketBits';
import useMarketMeta from '../../components/market/useMarketMeta';
import { KIND_META, KIND_ORDER } from '../../components/market/kinds';
import {
  MARKET_COLORS as C,
  MARKET_SHADOW_STRONG,
} from '../../components/market/theme';
import { MARKET_ROUTES } from '../../constants/marketRoutes';
import {
  fetchMarketListings,
  toggleSaveMarketListing,
} from '../../redux/slices/marketSlice';
import {useTranslation} from 'react-i18next';
import i18n from 'i18next';
import HubCard from '../../components/common/HubCard';
import VoiceActionButton from '../../components/voice/VoiceActionButton';
import VoiceFlowOverlay from '../../components/voice/VoiceFlowOverlay';
import { useMarketVoiceFlow } from '../../components/voice/flows/useFindVoiceFlows';
import { SortButton, ToggleChip } from '../../components/common/FilterControls';
import KindCard from '../../components/market/KindCard';

const { width } = Dimensions.get('window');
const GUTTER = 16;
const CARD_WIDTH = (width - GUTTER * 2 - 12) / 2;

const SORTS = [
  { key: 'newest', get label() {
    return i18n.t('marketHome.newest');
  } },
  { key: 'price_asc', get label() {
    return i18n.t('marketHome.priceLowToHigh');
  } },
  { key: 'price_desc', get label() {
    return i18n.t('marketHome.priceHighToLow');
  } },
];

const PAGE_SIZE = 20;

const TRUST_POINTS = [
  { icon: Wallet, get label() {
    return i18n.t('marketHome.noCommission');
  } },
  { icon: Handshake, get label() {
    return i18n.t('marketHome.negotiatePrice');
  } },
  { icon: ShieldCheck, get label() {
    return i18n.t('marketHome.payOnHandover');
  } },
];

export default function MarketHomeScreen({ navigation, route }) {
  const {t} = useTranslation();
  const [voiceOpen, setVoiceOpen] = useState(false);
  const voiceFlow = useMarketVoiceFlow(navigation);
  const dispatch = useDispatch();
  const { categories } = useMarketMeta();

  // "near me" uses where the phone is now, not the profile address
  const { location: liveLocation } = useLocation();
  const nearDistrict = liveLocation?.district || '';
  const {
    listings,
    pagination,
    listingsLoading,
    listingsLoadingMore,
    listingsError,
  } = useSelector(state => state.market);

  const [kind, setKind] = useState('');
  const [category, setCategory] = useState('');
  const [searchText, setSearchText] = useState('');
  const [search, setSearch] = useState('');
  const [sortIndex, setSortIndex] = useState(0);
  const [nearMe, setNearMe] = useState(false);
  const [deliveryOnly, setDeliveryOnly] = useState(false);
  const [organicOnly, setOrganicOnly] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const sort = SORTS[sortIndex];

  // the voice assistant and AI Guru open the market on one type of listing
  const startKind = route?.params?.kind;
  const startCategory = route?.params?.category;

  useEffect(() => {
    if (startKind) {
      setKind(startKind);
      setCategory(startCategory || '');
    }
  }, [startKind, startCategory]);

  const isLivestock = kind === 'LIVESTOCK';

  // debounce typing
  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchText.trim()), 400);
    return () => clearTimeout(timer);
  }, [searchText]);

  const categoryOptions = useMemo(
    () => [
      { key: '', label: t('marketHome.allCategories') },
      ...categories
        .filter(item => !kind || item.kind === kind)
        .map(item => ({ key: item.key, label: item.label })),
    ],
    [categories, kind, t],
  );

  const params = useMemo(
    () => ({
      kind,
      category,
      search,
      sort: sort.key,
      district: nearMe ? nearDistrict : '',
      deliveryAvailable: deliveryOnly ? 'true' : '',
      isOrganic: organicOnly && kind === 'PRODUCE' ? 'true' : '',
      excludeMine: 'true',
      limit: PAGE_SIZE,
    }),
    [
      kind,
      category,
      search,
      sort.key,
      nearMe,
      nearDistrict,
      deliveryOnly,
      organicOnly,
    ],
  );

  const loadFirstPage = useCallback(
    () => dispatch(fetchMarketListings({ params: { ...params, page: 1 } })),
    [dispatch, params],
  );

  useEffect(() => {
    loadFirstPage();
  }, [loadFirstPage]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadFirstPage();
    setRefreshing(false);
  }, [loadFirstPage]);

  const handleLoadMore = useCallback(() => {
    if (
      listingsLoading ||
      listingsLoadingMore ||
      pagination.page >= pagination.pages
    ) {
      return;
    }

    dispatch(
      fetchMarketListings({
        params: { ...params, page: pagination.page + 1 },
        append: true,
      }),
    );
  }, [dispatch, params, pagination, listingsLoading, listingsLoadingMore]);

  const handleKindChange = useCallback(value => {
    setKind(previous => (previous === value ? '' : value));
    setCategory('');
  }, []);

  const handleToggleSave = useCallback(
    listing =>
      dispatch(
        toggleSaveMarketListing({
          listingId: listing._id,
          save: !listing.isSaved,
        }),
      ),
    [dispatch],
  );

  const renderItem = useCallback(
    ({ item }) => (
      <ListingGridCard
        listing={item}
        width={CARD_WIDTH}
        onToggleSave={handleToggleSave}
        onPress={() =>
          navigation.navigate(MARKET_ROUTES.LISTING_DETAILS, {
            listingId: item._id,
          })
        }
      />
    ),
    [navigation, handleToggleSave],
  );

  const header = (
    <View>
      {/* HERO */}
      <MarketHero
        image={require('../../assets/bazar/bazar-hero.png')}
        onBack={() => navigation.goBack()}
        eyebrow={t('marketHome.farmerToFarmer')}
        title={t('marketHome.khetiMarket')}
        subtitle={t('marketHome.buyAndSellCropsEquipment')}
        right={
          <>
            <GlassButton
              onPress={() => navigation.navigate(MARKET_ROUTES.SAVED)}
            >
              <Bookmark size={19} color={C.white} />
            </GlassButton>
            <GlassButton
              onPress={() => navigation.navigate(MARKET_ROUTES.DEALS)}
            >
              <Handshake size={19} color={C.white} />
            </GlassButton>
          </>
        }
      >
        <View style={styles.trustRow}>
          {TRUST_POINTS.map(({ icon: Icon, label }) => (
            <View key={label} style={styles.trustPill}>
              <Icon size={12} color="#BFF0D2" />
              <Text style={styles.trustText}>{label}</Text>
            </View>
          ))}
        </View>
      </MarketHero>

      <View style={styles.searchWrap}>
        <View style={styles.searchBox}>
          <Search size={19} color={C.green} />
          <TextInput
            value={searchText}
            onChangeText={setSearchText}
            placeholder={
              isLivestock
                ? t('livestock.searchPlaceholder')
                : t('marketHome.searchSoybeanRotavatorUrea')
            }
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
      </View>

      <View style={styles.section}>
        {/* SELL CTA + SHORTCUTS */}
        <View style={styles.hubGrid}>
          <HubCard
            wide
            theme="amber"
            icon={Plus}
            title={
              isLivestock
                ? t('livestock.sellYourAnimal')
                : `${t('marketHome.sellOn')} ${t('marketHome.khetiMarket')}`
            }
            text={t('marketHome.listForFree')}
            onPress={() =>
              navigation.navigate(MARKET_ROUTES.SELL, kind ? { kind } : undefined)
            }
          />

          <HubCard
            theme="green"
            icon={Store}
            title={t('marketHome.myListings')}
            onPress={() => navigation.navigate(MARKET_ROUTES.MY_LISTINGS)}
          />

          <HubCard
            theme="blue"
            icon={Handshake}
            title={t('marketHome.myDeals')}
            onPress={() => navigation.navigate(MARKET_ROUTES.DEALS)}
          />
        </View>

        <VoiceActionButton
          label={t('voiceFlow.button.market')}
          onPress={() => setVoiceOpen(true)}
        />

        {/* SHOP BY TYPE */}
        <Text style={styles.sectionTitle}>{t('marketHome.shopByType')}</Text>
        <View style={styles.kindRow}>
          <View style={styles.kindCell}>
            <KindCard
              label={t('marketHome.everything')}
              tagline={t('marketHome.allListings')}
              icon={<LayoutGrid size={26} color={C.dark} />}
              color={C.dark}
              bg="#EEF1EF"
              selected={!kind}
              onPress={() => handleKindChange('')}
            />
          </View>
          {KIND_ORDER.map(key => {
            const meta = KIND_META[key];
            return (
              <View key={key} style={styles.kindCell}>
                <KindCard
                  {...meta}
                  selected={kind === key}
                  onPress={() => handleKindChange(key)}
                />
              </View>
            );
          })}
        </View>

        {/* CATEGORIES */}
        <View style={styles.block}>
          <ChipRow
            options={categoryOptions}
            value={category}
            onChange={setCategory}
          />
        </View>

        {/* FILTERS */}
        <View style={styles.filterRow}>
          {!!nearDistrict && (
            <ToggleChip
              label={t('marketHome.near', {nearDistrict})}
              active={nearMe}
              onPress={() => setNearMe(value => !value)}
            />
          )}
          <ToggleChip
            label={t('marketHome.delivery')}
            active={deliveryOnly}
            onPress={() => setDeliveryOnly(value => !value)}
          />
          {kind === 'PRODUCE' && (
            <ToggleChip
              label={t('marketHome.organic')}
              active={organicOnly}
              onPress={() => setOrganicOnly(value => !value)}
            />
          )}
        </View>

        {/* RESULTS HEADER */}
        <View style={styles.resultsHeader}>
          <View>
            <Text style={styles.sectionTitleFlat}>
              {kind ? KIND_META[kind].label : t('marketHome.freshListings')}
            </Text>
            <Text style={styles.resultCount}>
              {listingsLoading
                ? t('marketHome.searching')
                : t('marketHome.listingsFound', {total: pagination.total})}
            </Text>
          </View>

          <SortButton
            label={sort.label}
            onPress={() => setSortIndex(index => (index + 1) % SORTS.length)}
          />
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right']}>
      <TopInset />
      <FlatList
        data={listingsLoading && !refreshing ? [] : listings}
        keyExtractor={item => item._id}
        renderItem={renderItem}
        numColumns={2}
        columnWrapperStyle={styles.columns}
        ListHeaderComponent={header}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.4}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[C.green]}
            tintColor={C.white}
          />
        }
        ListEmptyComponent={
          listingsLoading ? (
            <LoadingState />
          ) : listingsError ? (
            <EmptyState
              icon={<PackageSearch size={30} color={C.green} />}
              title={t('marketHome.couldntLoadListings')}
              message={listingsError}
              actionLabel={t('marketHome.tryAgain')}
              onAction={loadFirstPage}
            />
          ) : (
            <EmptyState
              icon={<PackageSearch size={30} color={C.green} />}
              title={t('marketHome.noListingsFound')}
              message={t('marketHome.tryAnotherCategoryOrClear')}
              actionLabel={t('marketHome.sellSomething')}
              onAction={() => navigation.navigate(MARKET_ROUTES.SELL)}
            />
          )
        }
        ListFooterComponent={
          listingsLoadingMore ? (
            <ActivityIndicator color={C.green} style={styles.footerLoader} />
          ) : null
        }
      />

      <VoiceFlowOverlay
        visible={voiceOpen}
        flow={voiceFlow}
        onClose={() => setVoiceOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  hubGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 18 },
  container: { flex: 1, backgroundColor: C.bg },
  listContent: { paddingBottom: 40 },
  columns: { justifyContent: 'space-between', paddingHorizontal: GUTTER },
  section: { paddingHorizontal: GUTTER },
  block: { marginTop: 14 },

  searchWrap: { paddingHorizontal: 16, marginTop: 16 },
  searchBox: {
    height: 52,
    borderRadius: 18,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 10,
    ...MARKET_SHADOW_STRONG,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: C.dark,
    paddingVertical: 0,
    fontWeight: '600',
  },

  trustRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  trustPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  trustText: { color: C.white, fontSize: 10.5, fontWeight: '800' },

  ctaRow: { flexDirection: 'row', gap: 12, marginTop: 18 },

  sectionTitle: {
    marginTop: 24,
    marginBottom: 12,
    fontSize: 18,
    fontWeight: '900',
    color: C.dark,
    letterSpacing: -0.4,
  },
  sectionTitleFlat: {
    fontSize: 18,
    fontWeight: '900',
    color: C.dark,
    letterSpacing: -0.4,
  },

  kindRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  kindCell: { flexDirection: 'row', width: '31%', flexGrow: 1 },
  kindImageContain: { transform: [{ scale: 0.9 }] },

  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },

  resultsHeader: {
    marginTop: 24,
    marginBottom: 14,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  resultCount: {
    marginTop: 2,
    fontSize: 11.5,
    fontWeight: '700',
    color: C.muted,
  },
  footerLoader: { marginVertical: 16 },
});
