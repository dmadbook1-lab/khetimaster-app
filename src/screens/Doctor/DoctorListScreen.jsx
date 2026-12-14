import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check, Search, Stethoscope, X } from 'lucide-react-native';
import { useDispatch, useSelector } from 'react-redux';

import { useLocation } from '../../context/LocationContext';
import CareHero from '../../components/doctor/CareHero';
import { TopInset } from '../../components/market/MarketHero';
import {
  CareChips,
  CareEmpty,
  CareLoading,
} from '../../components/doctor/CareBits';
import {
  CARE as C,
  CARE_SHADOW,
  DOCTOR_BANNER,
} from '../../components/doctor/careTheme';
import DoctorCard from '../../components/doctor/DoctorCard';
import useDoctorMeta from '../../components/doctor/useDoctorMeta';
import { DOCTOR_ROUTES } from '../../constants/doctorRoutes';
import { fetchDoctors } from '../../redux/slices/doctorSlice';
import {useTranslation} from 'react-i18next';
import i18n from 'i18next';

const TYPES = [
  { key: '', image: require('../../assets/doctor/type-all.jpg'), get label() {
    return i18n.t('doctorList.allDoctors');
  } },
  { key: 'veterinarian', image: require('../../assets/doctor/type-vet.jpg'), get label() {
    return i18n.t('doctorList.vets');
  } },
  { key: 'agriculturalDoctor', image: require('../../assets/doctor/type-crop.jpg'), get label() {
    return i18n.t('doctorList.cropDoctors');
  } },
];

const SORTS = [
  { key: 'rating', get label() {
    return i18n.t('doctorList.topRated');
  } },
  { key: 'experience', get label() {
    return i18n.t('doctorList.mostConsultations');
  } },
  { key: 'fee_asc', get label() {
    return i18n.t('doctorList.lowestFee');
  } },
  { key: 'newest', get label() {
    return i18n.t('doctorList.newest');
  } },
];

const HERO = {
  '': {
    banner: DOCTOR_BANNER,
    get title() {
    return i18n.t('doctorList.findADoctor');
  },
    get subtitle() {
    return i18n.t('doctorList.vetsAndCropExpertsWho');
  },
  },
  veterinarian: {
    banner: require('../../assets/doctor/hero-vet.jpg'),
    get title() {
    return i18n.t('doctorList.veterinarians');
  },
    get subtitle() {
    return i18n.t('doctorList.forCowsBuffaloesGoatsPoultry');
  },
  },
  agriculturalDoctor: {
    banner: require('../../assets/doctor/hero-crop.jpg'),
    get title() {
    return i18n.t('doctorList.cropDoctors');
  },
    get subtitle() {
    return i18n.t('doctorList.forPestsLeafDiseaseSoil');
  },
  },
};

const PAGE_SIZE = 20;

export default function DoctorListScreen({ navigation, route }) {
  const {t} = useTranslation();
  const dispatch = useDispatch();
  const meta = useDoctorMeta();
  const initial = route.params || {};

  // "near me" uses where the phone is now, not the profile address
  const { location: liveLocation } = useLocation();
  const nearDistrict = liveLocation?.district || '';
  const { list, pagination, listLoading, listLoadingMore, listError } =
    useSelector(state => state.doctor);

  const [doctorType, setDoctorType] = useState(initial.doctorType || '');
  const [specialization, setSpecialization] = useState(
    initial.specialization || '',
  );
  const [searchText, setSearchText] = useState(initial.search || '');
  const [search, setSearch] = useState(initial.search || '');
  const [sort, setSort] = useState('rating');
  const [language, setLanguage] = useState('');
  const [freeOnly, setFreeOnly] = useState(false);
  // the home screen's "Doctors near you" opens the list with this on
  const [nearMe, setNearMe] = useState(!!initial.nearMe);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchText.trim()), 400);
    return () => clearTimeout(timer);
  }, [searchText]);

  const params = useMemo(
    () => ({
      doctorType,
      specialization,
      search,
      sort,
      language,
      freeOnly: freeOnly ? 'true' : '',
      district: nearMe ? nearDistrict : '',
      limit: PAGE_SIZE,
    }),
    [
      doctorType,
      specialization,
      search,
      sort,
      language,
      freeOnly,
      nearMe,
      nearDistrict,
    ],
  );

  const loadFirstPage = useCallback(
    () => dispatch(fetchDoctors({ params: { ...params, page: 1 } })),
    [dispatch, params],
  );

  useEffect(() => {
    loadFirstPage();
  }, [loadFirstPage]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadFirstPage();
    setRefreshing(false);
  };

  const handleLoadMore = () => {
    if (
      listLoading ||
      listLoadingMore ||
      pagination.page >= pagination.totalPages
    ) {
      return;
    }

    dispatch(
      fetchDoctors({
        params: { ...params, page: pagination.page + 1 },
        append: true,
      }),
    );
  };

  const changeType = key => {
    setDoctorType(key);
    setSpecialization('');
  };

  const specialityOptions = doctorType
    ? meta.specializations?.[doctorType] || []
    : [];
  const hero = HERO[doctorType] || HERO[''];

  const filterOptions = [
    {
      key: 'free',
      label: t('doctorList.freeOnly'),
      active: freeOnly,
      toggle: () => setFreeOnly(v => !v),
    },
    ...(nearDistrict
      ? [
          {
            key: 'near',
            label: t('doctorList.near', {nearDistrict}),
            active: nearMe,
            toggle: () => setNearMe(v => !v),
          },
        ]
      : []),
  ];

  const header = (
    <View style={styles.header}>
      <CareHero
        banner={hero.banner}
        eyebrow={
          listLoading ? t('doctorList.searching') : t('doctorList.doctorsFound', {total: pagination.total})
        }
        title={hero.title}
        subtitle={hero.subtitle}
        onBack={() => navigation.goBack()}
        compact
      />

      <View style={styles.filters}>
        <View style={styles.searchBox}>
          <Search size={18} color={C.teal} />
          <TextInput
            value={searchText}
            onChangeText={setSearchText}
            placeholder={t('doctorList.nameSpecialityQualification')}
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
        <View style={styles.types}>
          {TYPES.map(type => {
            const selected = type.key === doctorType;

            return (
              <TouchableOpacity
                key={type.key || 'all'}
                activeOpacity={0.88}
                onPress={() => changeType(type.key)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={[styles.typeCard, selected && styles.typeCardSelected]}
              >
                <Image
                  source={type.image}
                  style={styles.typeImage}
                  resizeMode="cover"
                />
                {selected && (
                  <View style={styles.typeCheck}>
                    <Check size={12} color={C.white} strokeWidth={3.5} />
                  </View>
                )}
                <View
                  style={[
                    styles.typeLabelBox,
                    selected && styles.typeLabelBoxSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.typeLabel,
                      selected && styles.typeLabelSelected,
                    ]}
                    numberOfLines={2}
                  >
                    {type.label}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {specialityOptions.length > 0 && (
          <CareChips
            scroll
            options={[
              { key: '', label: t('doctorList.anySpeciality') },
              ...specialityOptions,
            ]}
            value={specialization}
            onChange={setSpecialization}
            style={styles.chipRow}
          />
        )}

        <CareChips
          scroll
          options={SORTS}
          value={sort}
          onChange={setSort}
          style={styles.chipRow}
        />

        <View style={styles.toggleRow}>
          {filterOptions.map(option => (
            <TouchableOpacity
              key={option.key}
              activeOpacity={0.8}
              onPress={option.toggle}
              style={[styles.toggle, option.active && styles.toggleActive]}
            >
              <Text
                style={[
                  styles.toggleText,
                  option.active && styles.toggleTextActive,
                ]}
              >
                {option.label}
              </Text>
            </TouchableOpacity>
          ))}
          {(meta.languages || []).slice(0, 4).map(item => {
            const active = language === item;

            return (
              <TouchableOpacity
                key={item}
                activeOpacity={0.8}
                onPress={() => setLanguage(active ? '' : item)}
                style={[styles.toggle, active && styles.toggleActive]}
              >
                <Text
                  style={[styles.toggleText, active && styles.toggleTextActive]}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right']}>
      <TopInset />
      <FlatList
        data={listLoading && !refreshing ? [] : list}
        keyExtractor={item => item._id}
        renderItem={({ item }) => (
          <View style={styles.item}>
            <DoctorCard
              doctor={item}
              onPress={() =>
                navigation.navigate(DOCTOR_ROUTES.PROFILE, {
                  doctorId: item._id,
                })
              }
            />
          </View>
        )}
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
            colors={[C.teal]}
            tintColor={C.teal}
          />
        }
        ListEmptyComponent={
          listLoading ? (
            <CareLoading />
          ) : listError ? (
            <CareEmpty
              icon={<Stethoscope size={30} color={C.teal} />}
              title={t('doctorList.couldntLoadDoctors')}
              message={listError}
              actionLabel={t('doctorList.tryAgain')}
              onAction={loadFirstPage}
            />
          ) : (
            <CareEmpty
              icon={<Stethoscope size={30} color={C.teal} />}
              title={t('doctorList.noDoctorsMatch')}
              message={t('doctorList.tryAnotherSpecialityOrLanguage')}
            />
          )
        }
        ListFooterComponent={
          listLoadingMore ? (
            <ActivityIndicator color={C.teal} style={styles.footerLoader} />
          ) : null
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  listContent: { paddingBottom: 40 },
  header: { marginBottom: 14 },
  item: { paddingHorizontal: 16 },

  searchBox: {
    marginBottom: 12,
    height: 50,
    borderRadius: 25,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
    ...CARE_SHADOW,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: C.ink,
    paddingVertical: 0,
    fontWeight: '600',
  },

  filters: { paddingHorizontal: 16, marginTop: 16 },
  types: { flexDirection: 'row', gap: 10 },
  typeCard: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: C.white,
    backgroundColor: C.white,
    ...CARE_SHADOW,
  },
  typeCardSelected: { borderColor: C.teal },
  typeImage: {
    width: '100%',
    height: 86,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  typeCheck: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: C.teal,
    borderWidth: 2,
    borderColor: C.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeLabelBox: {
    minHeight: 38,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
  },
  typeLabelBoxSelected: { backgroundColor: C.teal },
  typeLabel: {
    fontSize: 12,
    fontWeight: '900',
    color: C.ink,
    textAlign: 'center',
  },
  typeLabelSelected: { color: C.white },
  chipRow: { marginTop: 12 },
  toggleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  toggle: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#B9C9C7',
  },
  toggleActive: {
    borderStyle: 'solid',
    borderColor: C.teal,
    backgroundColor: C.tealSoft,
  },
  toggleText: { fontSize: 11.5, fontWeight: '800', color: C.muted },
  toggleTextActive: { color: C.tealDark },
  footerLoader: { marginVertical: 16 },
});
