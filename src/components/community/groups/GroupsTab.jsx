import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Plus, Search } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import GroupRow from './GroupRow';
import { CARD_GUTTER, CARD_RADIUS, CARD_SHADOW, FIELD, rf } from '../theme';
import { getCommunitiesApi, joinCommunityApi } from '../../../api/communityApi';
import { COMMUNITY_ROUTES } from '../../../constants/communityRoutes';

/*
 * The "Communities" tab: the ones I joined, then the ones I can join.
 * refreshKey changes on pull-to-refresh.
 */
export default function GroupsTab({ navigation, refreshKey }) {
  const { t } = useTranslation();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [joining, setJoining] = useState(null);
  // only the latest request may set state
  const request = useRef(0);

  const load = useCallback(async () => {
    const id = ++request.current;

    try {
      const result = await getCommunitiesApi(query.trim());

      if (id === request.current) {
        setData(result);
        setError('');
      }
    } catch (e) {
      if (id === request.current) {
        setError(e.response?.data?.message || t('communities.couldntLoad'));
      }
    }
  }, [query, t]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  useEffect(() => {
    if (refreshKey) load();
  }, [refreshKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const open = community =>
    navigation.navigate(COMMUNITY_ROUTES.GROUP, { communityId: community._id });

  const join = async community => {
    setJoining(community._id);

    try {
      await joinCommunityApi(community._id, true);
      open(community);
    } catch (e) {
      Alert.alert(community.name, e.response?.data?.message || t('communities.somethingWentWrong'));
    } finally {
      setJoining(null);
    }
  };

  const renderSection = (title, items, canJoin) =>
    items.length ? (
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{title}</Text>
        {items.map(community => (
          <GroupRow
            key={community._id}
            community={community}
            onPress={() => open(community)}
            onJoin={canJoin ? () => join(community) : undefined}
            joining={joining === community._id}
          />
        ))}
      </View>
    ) : null;

  return (
    <View>
      <Pressable
        style={styles.create}
        onPress={() => navigation.navigate(COMMUNITY_ROUTES.GROUP_FORM)}
        accessibilityRole="button"
      >
        <Plus size={18} color="#FFFFFF" strokeWidth={2.6} />
        <Text style={styles.createText}>{t('communities.createCommunity')}</Text>
      </Pressable>

      <View style={styles.search}>
        <Search size={17} color={FIELD.FOREST} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t('communities.searchCommunities')}
          placeholderTextColor={FIELD.BARK}
          style={styles.searchInput}
        />
      </View>

      {error ? (
        <Pressable onPress={load}>
          <Text style={styles.message}>{`${error}\n${t('common.try_again')}`}</Text>
        </Pressable>
      ) : null}

      {!data ? (
        error ? null : <ActivityIndicator style={styles.loader} color={FIELD.FOREST} />
      ) : (
        <>
          {renderSection(t('communities.yourCommunities'), data.mine, false)}
          {renderSection(t('communities.discover'), data.discover, true)}
          {!data.mine.length && !data.discover.length ? (
            <Text style={styles.message}>{t('communities.noneFound')}</Text>
          ) : null}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  create: {
    marginHorizontal: CARD_GUTTER,
    marginBottom: 12,
    height: 46,
    borderRadius: 23,
    backgroundColor: FIELD.DEEP,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  createText: { fontSize: rf(14), fontWeight: '700', color: '#FFFFFF' },
  search: {
    marginHorizontal: CARD_GUTTER,
    marginBottom: 14,
    paddingHorizontal: 14,
    height: 44,
    borderRadius: 22,
    backgroundColor: FIELD.CARD,
    borderWidth: 1,
    borderColor: FIELD.LINE,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: { flex: 1, padding: 0, fontSize: rf(13.5), color: FIELD.INK },
  card: {
    marginHorizontal: CARD_GUTTER,
    marginBottom: 14,
    paddingVertical: 8,
    borderRadius: CARD_RADIUS,
    backgroundColor: FIELD.CARD,
    ...CARD_SHADOW,
  },
  cardTitle: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    fontSize: rf(13),
    fontWeight: '800',
    color: FIELD.BARK,
  },
  loader: { marginVertical: 40 },
  message: {
    paddingHorizontal: 36,
    paddingVertical: 24,
    textAlign: 'center',
    fontSize: rf(13.5),
    color: FIELD.BARK,
  },
});
