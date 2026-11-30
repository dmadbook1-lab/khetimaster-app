import React, { useEffect, useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-react-native';
import { useDispatch, useSelector } from 'react-redux';

import MarketHero, {
  GlassButton,
  TopInset,
} from '../../components/market/MarketHero';
import { SegmentTabs } from '../../components/market/MarketBits';
import {
  MARKET_COLORS as C,
  MARKET_SHADOW,
} from '../../components/market/theme';
import useMandiSetup from '../../components/mandi/useMandiSetup';
import CropPhoto from '../../components/mandi/CropPhoto';
import { MANDI_BANNER } from '../../components/mandi/cropVisuals';
import CropColumns from '../../components/mandi/CropColumns';
import TintedCard from '../../components/common/TintedCard';
import { MANDI_ROUTES } from '../../constants/mandiRoutes';
import { fetchMandiSummary } from '../../redux/slices/mandiSlice';
import {
  scopeLabel,
  scopeParams,
  searchCrops,
  summaryKey,
} from '../../utils/mandiFormat';
import {useTranslation} from 'react-i18next';
import {tOpt} from '../../utils/tOpt';

const MAX_CROPS = 4;
const DEFAULT_CROPS = ['onion', 'tomato', 'potato'];

export default function CompareCropsScreen({ navigation, route }) {
  const {t} = useTranslation();
  const dispatch = useDispatch();
  const { crops, location } = useMandiSetup();
  const { summaries, recentCrops } = useSelector(state => state.mandi);

  const [picked, setPicked] = useState(() => {
    const start = route.params?.cropId;
    const ids = [
      ...(start ? [start] : []),
      ...recentCrops.map(item => item.id),
      ...DEFAULT_CROPS,
    ];
    return [...new Set(ids)].slice(0, 3);
  });
  const [scope, setScope] = useState(location?.state ? 'state' : 'india');
  const [adding, setAdding] = useState(false);
  const [search, setSearch] = useState('');

  const place = scopeParams(scope, location);
  const placeName = scopeLabel(scope, location);

  // one at a time: each crop is a fresh data.gov.in query on the server
  const load = force => {
    let cancelled = false;

    (async () => {
      for (const id of picked) {
        if (cancelled) return;
        await dispatch(fetchMandiSummary({ crop: id, ...place, force }));
      }
    })();

    return () => {
      cancelled = true;
    };
  };

  useEffect(
    () => load(false),
    // place values are the real dependencies
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [picked, place.state, place.district],
  );

  const byId = useMemo(
    () => new Map(crops.map(crop => [crop.id, crop])),
    [crops],
  );

  const rows = picked.map(id => {
    const entry = summaries[summaryKey({ crop: id, ...place })] || {};
    const crop = byId.get(id);

    return {
      id,
      name: crop?.name || id,
      category: crop?.category,
      loading: !entry.status || entry.status === 'loading',
      error: entry.status === 'error' ? entry.error : null,
      average: entry.summary?.averageModalPrice ?? null,
      summary: entry.summary,
    };
  });

  const remove = id =>
    setPicked(previous => previous.filter(item => item !== id));

  const add = id => {
    setPicked(previous =>
      previous.includes(id) || previous.length >= MAX_CROPS
        ? previous
        : [...previous, id],
    );
    setAdding(false);
    setSearch('');
  };

  const choices = searchCrops(crops, search).filter(
    crop => !picked.includes(crop.id),
  );

  const scopeOptions = [
    ...(location?.district
      ? [{ key: 'district', label: location.district }]
      : []),
    ...(location?.state ? [{ key: 'state', label: location.state }] : []),
    { key: 'india', label: t('compareCrops.allIndia') },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right']}>
      <TopInset />
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >
        <MarketHero
          banner={MANDI_BANNER}
          onBack={() => navigation.goBack()}
          eyebrow={t('compareCrops.compare', {placeName})}
          title={t('compareCrops.whichCropPaysMore')}
          right={
            <GlassButton onPress={() => load(true)}>
              <RefreshCw size={18} color={C.white} />
            </GlassButton>
          }
        />

        <View style={styles.body}>
          {scopeOptions.length > 1 && (
            <View style={styles.scope}>
              <SegmentTabs
                options={scopeOptions}
                value={scope}
                onChange={setScope}
              />
            </View>
          )}

          {/* PICKED */}
          <Text style={styles.label}>
            {t('compareCrops.yourCrops', {length: picked.length, MAX_CROPS})}
          </Text>
          <View style={styles.pickedRow}>
            {rows.map(row => (
              <View key={row.id} style={styles.pickedChip}>
                <CropPhoto
                  cropId={row.id}
                  category={row.category}
                  style={styles.pickedPhoto}
                  iconSize={14}
                />
                <Text style={styles.pickedText} numberOfLines={1}>
                  {tOpt(row.name)}
                </Text>
                {picked.length > 1 && (
                  <TouchableOpacity hitSlop={8} onPress={() => remove(row.id)}>
                    <X size={15} color={C.muted} />
                  </TouchableOpacity>
                )}
              </View>
            ))}
            {picked.length < MAX_CROPS && (
              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.addChip}
                onPress={() => setAdding(value => !value)}
              >
                <Plus size={15} color={C.green} />
                <Text style={styles.addText}>{t('compareCrops.addCrop')}</Text>
              </TouchableOpacity>
            )}
          </View>

          {adding && (
            <View style={styles.picker}>
              <View style={styles.searchBox}>
                <Search size={16} color={C.muted} />
                <TextInput
                  value={search}
                  onChangeText={setSearch}
                  placeholder={t('compareCrops.searchCrop')}
                  placeholderTextColor={C.placeholder}
                  style={styles.searchInput}
                  autoFocus
                />
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.choiceList}
                keyboardShouldPersistTaps="handled"
              >
                {choices.slice(0, 20).map(crop => (
                  <TouchableOpacity
                    key={crop.id}
                    activeOpacity={0.85}
                    style={styles.choice}
                    onPress={() => add(crop.id)}
                  >
                    <CropPhoto
                      cropId={crop.id}
                      category={crop.category}
                      style={styles.choicePhoto}
                    />
                    <Text style={styles.choiceText} numberOfLines={1}>
                      {tOpt(crop.name)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {/* CHART: tallest column pays the most; tap one for its mandis */}
          <TintedCard tone="green" style={styles.chartCard}>
            <CropColumns
              items={rows.map(row => ({
                id: row.id,
                name: tOpt(row.name),
                rawName: row.name,
                category: row.category,
                value: row.average,
                loading: row.loading,
              }))}
              onPress={item =>
                navigation.navigate(MANDI_ROUTES.CROP, {
                  cropId: item.id,
                  cropName: item.rawName,
                })
              }
            />
          </TintedCard>

          {rows
            .filter(row => !row.loading && !row.average)
            .map(row => (
              <Text key={row.id} style={styles.note}>
                {tOpt(row.name)}:{' '}
                {row.error || t('compareCrops.noPriceIn', { placeName })}
              </Text>
            ))}

          <Text style={styles.note}>
            {t('compareCrops.averageOfAllMandisIn', {placeName})}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  chartCard: { marginTop: 18 },
  container: { flex: 1, backgroundColor: C.bg },
  scrollContent: { paddingBottom: 40 },
  body: { paddingHorizontal: 16 },
  scope: { marginTop: 16 },

  label: {
    fontSize: 13,
    fontWeight: '900',
    color: C.muted,
    marginTop: 18,
    marginBottom: 10,
  },
  pickedRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pickedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    maxWidth: '48%',
    paddingLeft: 4,
    paddingRight: 10,
    paddingVertical: 4,
    borderRadius: 22,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
  },
  pickedPhoto: { width: 30, height: 30, borderRadius: 15 },
  pickedText: {
    flexShrink: 1,
    fontSize: 13,
    fontWeight: '900',
    color: C.dark,
  },
  addChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 22,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: C.green,
    backgroundColor: C.lightGreen,
  },
  addText: { fontSize: 13, fontWeight: '900', color: C.green },

  picker: {
    marginTop: 12,
    padding: 12,
    borderRadius: 20,
    backgroundColor: C.white,
    ...MARKET_SHADOW,
  },
  searchBox: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.input,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
  },
  searchInput: { flex: 1, fontSize: 14, color: C.dark, paddingVertical: 0 },
  choiceList: { gap: 10, paddingTop: 12 },
  choice: { width: 74, alignItems: 'center' },
  choicePhoto: { width: 64, height: 64, borderRadius: 16 },
  choiceText: {
    fontSize: 11,
    fontWeight: '800',
    color: C.text,
    marginTop: 5,
  },


  note: {
    fontSize: 11.5,
    fontWeight: '600',
    color: C.muted,
    marginTop: 16,
    textAlign: 'center',
    lineHeight: 17,
  },
});
