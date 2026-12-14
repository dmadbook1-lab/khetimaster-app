import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import {
  ArrowLeft,
  BadgeCheck,
  Ellipsis,
  Images,
  LogOut,
  Pencil,
  Trash2,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { GroupAvatar } from '../../components/community/groups/GroupRow';
import Avatar from '../../components/community/social/Avatar';
import FeedPostCard from '../../components/community/social/FeedPostCard';
import OptionsSheet from '../../components/community/social/OptionsSheet';
import usePostInteractions from '../../components/community/social/usePostInteractions';
import {
  CARD_GUTTER,
  CARD_RADIUS,
  CARD_SHADOW,
  FIELD,
  rf,
} from '../../components/community/theme';
import {
  deleteCommunityApi,
  getCommunityApi,
  getCommunityPostsApi,
  joinCommunityApi,
} from '../../api/communityApi';
import { upsertCommunityPosts } from '../../redux/slices/communitySlice';
import { COMMUNITY_ROUTES } from '../../constants/communityRoutes';
import { formatCount } from '../../utils/communityFormat';

/*
 * One community: its header and the updates members posted in it.
 *
 * params: communityId
 */
export default function CommunityGroupScreen({ navigation, route }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const isFocused = useIsFocused();
  const { communityId } = route.params;

  const me = useSelector(state => state.auth.user);
  const postsById = useSelector(state => state.community.postsById);
  // posts I shared here since the screen was loaded
  const myNewIds = useSelector(state => state.community.groupNewPosts[communityId]);

  const [community, setCommunity] = useState(null);
  const [list, setList] = useState({ ids: [], page: 0, pages: 1 });
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [joining, setJoining] = useState(false);
  const [menu, setMenu] = useState(false);
  const [activeId, setActiveId] = useState(null);
  const [muted, setMuted] = useState(true);
  const loading = useRef(false);

  const { actions, sheets } = usePostInteractions(navigation);

  const fail = useCallback(
    e => e.response?.data?.message || t('communities.somethingWentWrong'),
    [t],
  );

  const loadPosts = useCallback(
    async page => {
      if (loading.current) return;

      loading.current = true;

      try {
        const data = await getCommunityPostsApi(communityId, page);

        dispatch(upsertCommunityPosts(data.posts));

        const ids = data.posts.map(post => post._id);

        setList(prev => ({
          ids: page === 1 ? ids : [...prev.ids, ...ids.filter(id => !prev.ids.includes(id))],
          page,
          pages: data.pages || 1,
        }));
        setError('');
      } catch (e) {
        setError(fail(e));
      } finally {
        loading.current = false;
      }
    },
    [communityId, dispatch, fail],
  );

  // the header is reloaded on focus so edits show up
  useFocusEffect(
    useCallback(() => {
      getCommunityApi(communityId)
        .then(data => setCommunity(data.community))
        .catch(e => setError(fail(e)));
    }, [communityId, fail]),
  );

  useEffect(() => {
    loadPosts(1);
  }, [loadPosts]);

  const refresh = async () => {
    setRefreshing(true);
    await loadPosts(1);
    setRefreshing(false);
  };

  const setMembership = async join => {
    setJoining(true);

    try {
      const data = await joinCommunityApi(communityId, join);

      setCommunity(data.community);
    } catch (e) {
      Alert.alert(community.name, fail(e));
    } finally {
      setJoining(false);
    }
  };

  const confirm = (title, button, onPress) =>
    Alert.alert(title, undefined, [
      { text: t('common.cancel'), style: 'cancel' },
      { text: button, style: 'destructive', onPress },
    ]);

  const remove = async () => {
    try {
      await deleteCommunityApi(communityId);
      navigation.goBack();
    } catch (e) {
      Alert.alert(community.name, fail(e));
    }
  };

  const createPost = () =>
    navigation.navigate(COMMUNITY_ROUTES.CREATE, {
      type: 'post',
      communityId,
      communityName: community.name,
    });

  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 60 }).current;
  const onViewableItemsChanged = useRef(({ viewableItems }) => {
    setActiveId(viewableItems[0]?.item || null);
  }).current;

  const ids = [...new Set([...(myNewIds || []), ...list.ids])].filter(id => postsById[id]);

  const menuOptions = community?.isOwner
    ? [
        {
          key: 'edit',
          label: t('communities.editCommunity'),
          Icon: Pencil,
          onPress: () => navigation.navigate(COMMUNITY_ROUTES.GROUP_FORM, { community }),
        },
        {
          key: 'delete',
          label: t('communities.deleteCommunity'),
          Icon: Trash2,
          destructive: true,
          onPress: () =>
            confirm(t('communities.deleteConfirm'), t('common.delete'), remove),
        },
      ]
    : [
        {
          key: 'leave',
          label: t('communities.leaveCommunity'),
          Icon: LogOut,
          destructive: true,
          onPress: () =>
            confirm(t('communities.leaveConfirm'), t('communities.leave'), () =>
              setMembership(false),
            ),
        },
      ];

  const header = community ? (
    <>
      <View style={styles.info}>
        <GroupAvatar community={community} size={72} />
        <View style={styles.nameRow}>
          <Text style={styles.name}>{community.name}</Text>
          {community.isOfficial ? (
            <BadgeCheck size={18} color="#FFFFFF" fill={FIELD.FOREST} />
          ) : null}
        </View>
        <Text style={styles.members}>
          {t('communities.members', { total: formatCount(community.membersCount) })}
        </Text>
        {community.description ? (
          <Text style={styles.description}>{community.description}</Text>
        ) : null}

        {community.isMember ? null : (
          <Pressable
            style={styles.join}
            onPress={() => setMembership(true)}
            disabled={joining}
            accessibilityRole="button"
          >
            {joining ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.joinText}>{t('communities.joinCommunity')}</Text>
            )}
          </Pressable>
        )}
      </View>

      {community.isMember ? (
        <Pressable style={styles.composer} onPress={createPost} accessibilityRole="button">
          <Avatar user={me && { ...me, _id: me.id }} size={40} />
          <Text numberOfLines={1} style={styles.composerText}>
            {t('communities.shareSomething')}
          </Text>
          <Images size={20} color={FIELD.FOREST} />
        </Pressable>
      ) : null}
    </>
  ) : null;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.bar}>
        <Pressable hitSlop={10} onPress={() => navigation.goBack()} style={styles.barButton}>
          <ArrowLeft size={22} color={FIELD.INK} />
        </Pressable>
        <Text numberOfLines={1} style={styles.barTitle}>
          {community?.name}
        </Text>
        {community?.isMember ? (
          <Pressable hitSlop={10} onPress={() => setMenu(true)} style={styles.barButton}>
            <Ellipsis size={22} color={FIELD.INK} />
          </Pressable>
        ) : (
          <View style={styles.barButton} />
        )}
      </View>

      <FlatList
        data={community ? ids : []}
        keyExtractor={item => item}
        renderItem={({ item }) => (
          <FeedPostCard
            postId={item}
            hideCommunity
            isActive={isFocused && item === activeId}
            actions={actions}
            muted={muted}
            onToggleMute={() => setMuted(value => !value)}
          />
        )}
        ListHeaderComponent={header}
        ListEmptyComponent={
          error ? (
            <Text style={styles.empty}>{error}</Text>
          ) : !community || !list.page ? (
            <ActivityIndicator style={styles.loader} color={FIELD.FOREST} />
          ) : (
            <Text style={styles.empty}>{t('communities.noPostsYet')}</Text>
          )
        }
        onEndReachedThreshold={0.6}
        onEndReached={() => {
          if (list.page && list.page < list.pages) loadPosts(list.page + 1);
        }}
        viewabilityConfig={viewabilityConfig}
        onViewableItemsChanged={onViewableItemsChanged}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={FIELD.FOREST}
            colors={[FIELD.FOREST]}
          />
        }
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      />

      <OptionsSheet
        visible={menu}
        onClose={() => setMenu(false)}
        title={community?.name}
        options={menuOptions}
      />

      {sheets}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: FIELD.SOIL },
  bar: {
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  barButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  barTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: rf(16),
    fontWeight: '800',
    color: FIELD.INK,
  },
  content: { paddingTop: 4, paddingBottom: 40 },
  info: {
    marginHorizontal: CARD_GUTTER,
    marginBottom: 14,
    padding: 18,
    alignItems: 'center',
    gap: 6,
    borderRadius: CARD_RADIUS,
    backgroundColor: FIELD.CARD,
    ...CARD_SHADOW,
  },
  nameRow: { marginTop: 4, flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: {
    flexShrink: 1,
    textAlign: 'center',
    fontSize: rf(18),
    fontWeight: '800',
    color: FIELD.INK,
  },
  members: { fontSize: rf(12.5), fontWeight: '600', color: FIELD.FOREST },
  description: {
    textAlign: 'center',
    fontSize: rf(13),
    lineHeight: rf(19),
    color: FIELD.BARK,
  },
  join: {
    marginTop: 8,
    alignSelf: 'stretch',
    height: 44,
    borderRadius: 22,
    backgroundColor: FIELD.FOREST,
    alignItems: 'center',
    justifyContent: 'center',
  },
  joinText: { fontSize: rf(14), fontWeight: '700', color: '#FFFFFF' },
  composer: {
    marginHorizontal: CARD_GUTTER,
    marginBottom: 14,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: CARD_RADIUS,
    backgroundColor: FIELD.CARD,
    ...CARD_SHADOW,
  },
  composerText: { flex: 1, fontSize: rf(14), color: FIELD.BARK },
  loader: { marginVertical: 40 },
  empty: {
    paddingHorizontal: 36,
    paddingVertical: 32,
    textAlign: 'center',
    fontSize: rf(13.5),
    color: FIELD.BARK,
  },
});
