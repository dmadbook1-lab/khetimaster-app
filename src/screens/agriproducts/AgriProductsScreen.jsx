import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { BadgePercent, PackageSearch, Search, X } from 'lucide-react-native';
import { useDispatch, useSelector } from 'react-redux';
import LinearGradient from 'react-native-linear-gradient';
import { useTranslation } from 'react-i18next';

import BottomTabBar, { useBottomTabBarInset } from '../../common/BottomTabBar';
import { ShopHeader } from '../../components/agriproducts/agriUi';
import ProductCard, {
  CARD_GAP,
  SIDE_PADDING,
} from '../../components/agriproducts/ProductCard';
import ShopHeroCarousel from '../../components/agriproducts/ShopHeroCarousel';
import {
  AdvisorCard,
  CartBar,
  CategoryTiles,
  PerksStrip,
  ProductSkeletons,
  SectionTitle,
} from '../../components/agriproducts/ShopSections';
import { EmptyState } from '../../components/market/MarketBits';
import { MARKET_COLORS as C } from '../../components/market/theme';
import Toast, { useToast } from '../../components/common/Toast';
import { getAgriMetaApi, getAgriProductsApi } from '../../api/agriApi';
import {
  addToAgriCart,
  agriError,
  fetchAgriCart,
} from '../../redux/slices/agriCartSlice';
import { AGRI_ROUTES } from '../../constants/agriRoutes';
import { categoryLabel } from '../../utils/agriFormat';

const SORTS = [
  ['popular', 'agriShop.sortPopular'],
  ['newest', 'agriShop.sortNewest'],
  ['price_asc', 'agriShop.sortPriceLow'],
  ['price_desc', 'agriShop.sortPriceHigh'],
  ['rating', 'agriShop.sortRating'],
];

function Chip({ label, active, onPress }) {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={[styles.chip, active && styles.chipActive]}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

export default function AgriProductsScreen({ navigation, route }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const toast = useToast();
  const tabBarInset = useBottomTabBarInset();
  const busyId = useSelector(state => state.agriCart.busyId);
  const cart = useSelector(state => state.agriCart.cart);
  const listRef = useRef(null);
  // where "All products" starts, for the hero "shop now" button
  const productsY = useRef(0);

  const [meta, setMeta] = useState(null);
  const [featured, setFeatured] = useState([]);
  const [deals, setDeals] = useState([]);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(route?.params?.category || null);
  const [sort, setSort] = useState('popular');
  const [list, setList] = useState({
    products: [],
    page: 1,
    totalPages: 0,
    loading: true,
    more: false,
    error: null,
  });
  const requestId = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 400);
    return () => clearTimeout(timer);
  }, [search]);

  const load = useCallback(
    async (page = 1) => {
      const id = ++requestId.current;
      setList(s => ({
        ...s,
        loading: page === 1,
        more: page > 1,
        error: null,
      }));

      try {
        const result = await getAgriProductsApi({
          page,
          limit: 20,
          sort,
          category: category || undefined,
          search: query || undefined,
        });
        if (id !== requestId.current) return;

        setList(s => ({
          products: page === 1 ? result.data : [...s.products, ...result.data],
          page,
          totalPages: result.pagination.totalPages,
          loading: false,
          more: false,
          error: null,
        }));
      } catch (error) {
        if (id !== requestId.current) return;
        setList(s => ({ ...s, loading: false, more: false, error: agriError(error) }));
      }
    },
    [category, query, sort],
  );

  const loadHeader = useCallback(async () => {
    try {
      const [metaResult, featuredResult, popularResult] = await Promise.all([
        getAgriMetaApi(),
        getAgriProductsApi({ featured: 'true', limit: 8 }),
        getAgriProductsApi({ sort: 'popular', limit: 40 }),
      ]);
      setMeta(metaResult);
      setFeatured(featuredResult.data);
      setDeals(
        popularResult.data
          .filter(p => p.discount > 0 && p.inStock)
          .sort((a, b) => b.discount - a.discount)
          .slice(0, 8),
      );
    } catch {
      // the product list shows the error and the retry button
    }
  }, []);

  // stock and prices may have changed while away
  useFocusEffect(
    useCallback(() => {
      load(1);
      loadHeader();
      dispatch(fetchAgriCart());
    }, [dispatch, load, loadHeader]),
  );

  const add = async product => {
    try {
      await dispatch(
        addToAgriCart({
          productId: product._id,
          variantId: product.defaultVariantId,
          quantity: 1,
        }),
      ).unwrap();
      toast.show(t('agriShop.addedToCart'));
    } catch (message) {
      toast.show(String(message), 'info');
    }
  };

  const open = product =>
    navigation.navigate(AGRI_ROUTES.PRODUCT, { productId: product._id });

  const browsing = !query && !category;
  const categories = (meta?.categories || []).filter(
    c => c.count > 0 || c.key === category,
  );

  // a hero slide or a category: filter, or jump down to every product
  const selectSlide = key => {
    if (key) {
      setCategory(key);
      return;
    }
    listRef.current?.scrollToOffset({ offset: productsY.current, animated: true });
  };

  const rail = products => (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.bleed}
      contentContainerStyle={styles.rail}
    >
      {products.map(product => (
        <ProductCard
          key={product._id}
          product={product}
          compact
          onPress={() => open(product)}
        />
      ))}
    </ScrollView>
  );

  const listTitle = query
    ? t('agriShop.searchResults')
    : category
    ? categoryLabel(category)
    : t('agriShop.allProducts');

  const header = (
    <View>
      {browsing && (
        <>
          <ShopHeroCarousel categories={meta?.categories || []} onSelect={selectSlide} />
          <PerksStrip freeDeliveryThreshold={meta?.freeDeliveryThreshold} />
        </>
      )}

      {!query && (
        <>
          <SectionTitle title={t('agriShop.shopByCategory')} />
          <CategoryTiles
            categories={categories}
            selected={category}
            onSelect={setCategory}
          />
        </>
      )}

      {browsing && deals.length > 0 && (
        <LinearGradient colors={['#FFF3DF', '#FFFBF3']} style={styles.deals}>
          <View style={styles.dealsHead}>
            <View style={styles.dealsIcon}>
              <BadgePercent size={20} color="#FFFFFF" strokeWidth={2.4} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.dealsTitle}>{t('agriShop.topDeals')}</Text>
              <Text style={styles.dealsSubtitle}>{t('agriShop.topDealsHint')}</Text>
            </View>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.dealsRail}
          >
            {deals.map(product => (
              <ProductCard
                key={product._id}
                product={product}
                compact
                onPress={() => open(product)}
              />
            ))}
          </ScrollView>
        </LinearGradient>
      )}

      {browsing && featured.length > 0 && (
        <>
          <SectionTitle
            title={t('agriShop.recommended')}
            subtitle={t('agriShop.recommendedHint')}
          />
          {rail(featured)}
        </>
      )}

      {browsing && <AdvisorCard onPress={() => navigation.navigate('AIGuru')} />}

      <View
        onLayout={event => {
          productsY.current = event.nativeEvent.layout.y;
        }}
      >
        <SectionTitle title={listTitle} />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.bleed}
          contentContainerStyle={styles.chipRow}
        >
          {SORTS.map(([key, label]) => (
            <Chip key={key} label={t(label)} active={sort === key} onPress={() => setSort(key)} />
          ))}
        </ScrollView>
      </View>
    </View>
  );

  const empty = list.loading ? (
    <ProductSkeletons />
  ) : list.error ? (
    <EmptyState
      title={t('agriShop.couldNotLoad')}
      message={list.error}
      actionLabel={t('agriShop.tryAgain')}
      onAction={() => load(1)}
    />
  ) : (
    <EmptyState
      icon={<PackageSearch size={30} color={C.green} />}
      title={t('agriShop.noProducts')}
      message={t(browsing ? 'agriShop.noProductsYet' : 'agriShop.noProductsMatch')}
    />
  );

  const showCartBar = cart.totalItems > 0;
  // clears the tab bar and its raised middle button
  const cartBarBottom = 118 + tabBarInset;

  return (
    <View style={styles.screen}>
      <ShopHeader
        navigation={navigation}
        title={t('agriShop.title')}
        subtitle={meta ? t('agriShop.productCount', { count: meta.total }) : ''}
        showCart
        showOrders
        labels={{ cart: t('agriShop.cart'), orders: t('agriShop.myOrders'), back: t('common.back') }}
      >
        <View style={styles.searchBox}>
          <Search size={19} color={C.green} strokeWidth={2.6} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={t('agriShop.searchPlaceholder')}
            placeholderTextColor="#8A9690"
            style={styles.searchInput}
            returnKeyType="search"
            maxLength={80}
          />
          {!!search && (
            <TouchableOpacity hitSlop={10} onPress={() => setSearch('')}>
              <X size={18} color="#8A9690" />
            </TouchableOpacity>
          )}
        </View>
      </ShopHeader>
      <FlatList
        ref={listRef}
        data={list.loading ? [] : list.products}
        keyExtractor={item => item._id}
        numColumns={2}
        columnWrapperStyle={styles.column}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: (showCartBar ? 190 : 125) + tabBarInset },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        ListFooterComponent={
          list.more ? <ActivityIndicator color={C.green} style={styles.footer} /> : null
        }
        onEndReachedThreshold={0.4}
        onEndReached={() => {
          if (!list.loading && !list.more && !list.error && list.page < list.totalPages) {
            load(list.page + 1);
          }
        }}
        refreshControl={
          <RefreshControl
            refreshing={false}
            onRefresh={() => {
              load(1);
              loadHeader();
            }}
            colors={[C.green]}
            tintColor={C.green}
          />
        }
        renderItem={({ item }) => (
          <ProductCard
            product={item}
            busy={busyId === item.defaultVariantId}
            onPress={() => open(item)}
            onAdd={() => add(item)}
          />
        )}
      />
      {showCartBar && (
        <CartBar
          count={cart.totalItems}
          total={cart.subtotal}
          bottom={cartBarBottom}
          onPress={() => navigation.navigate(AGRI_ROUTES.CART)}
        />
      )}
      <Toast {...toast.toastProps} bottomOffset={showCartBar ? 190 : 125} />
      <BottomTabBar navigation={navigation} active="Bazaar" />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  flex: { flex: 1 },
  content: { paddingHorizontal: SIDE_PADDING },
  column: { gap: CARD_GAP, marginBottom: CARD_GAP },
  bleed: { marginHorizontal: -SIDE_PADDING },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    marginTop: 13,
  },
  searchInput: { flex: 1, fontSize: 14, fontWeight: '700', color: C.dark, padding: 0 },
  rail: {
    gap: CARD_GAP,
    paddingHorizontal: SIDE_PADDING,
    paddingTop: 12,
    paddingBottom: 6,
  },
  deals: { marginTop: 22, marginHorizontal: -SIDE_PADDING, paddingVertical: 16 },
  dealsHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: SIDE_PADDING,
  },
  dealsIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: C.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dealsTitle: { fontSize: 18.5, fontWeight: '900', color: '#4A2500', letterSpacing: -0.3 },
  dealsSubtitle: { marginTop: 2, fontSize: 11.5, fontWeight: '700', color: '#8A5A22' },
  dealsRail: {
    gap: CARD_GAP,
    paddingHorizontal: SIDE_PADDING,
    paddingTop: 14,
    paddingBottom: 4,
  },
  chipRow: { gap: 8, paddingHorizontal: SIDE_PADDING, paddingVertical: 12 },
  chip: {
    height: 36,
    borderRadius: 18,
    paddingHorizontal: 15,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipActive: { backgroundColor: C.greenDeep, borderColor: C.greenDeep },
  chipText: { fontSize: 12.5, fontWeight: '800', color: C.text },
  chipTextActive: { color: '#FFFFFF' },
  footer: { marginVertical: 16 },
});
