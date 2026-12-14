import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { BadgeCheck, Briefcase, Package, Sprout, UsersRound } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import Avatar from '../social/Avatar';
import { FIELD, rf } from '../theme';
import { formatCount } from '../../../utils/communityFormat';

const OFFICIAL_ICONS = {
  farmers: Sprout,
  'agri-producers': Package,
  businesses: Briefcase,
};

// Photo if the community has one, otherwise an icon
export function GroupAvatar({ community, size = 48 }) {
  if (community.avatar) {
    return <Avatar user={{ ...community, fullName: community.name }} size={size} />;
  }

  const Icon = OFFICIAL_ICONS[community.slug] || UsersRound;

  return (
    <View style={[styles.icon, { width: size, height: size, borderRadius: size / 2 }]}>
      <Icon size={size * 0.48} color={FIELD.FOREST} strokeWidth={2} />
    </View>
  );
}

export default function GroupRow({ community, onPress, onJoin, joining }) {
  const { t } = useTranslation();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <GroupAvatar community={community} />

      <View style={styles.text}>
        <View style={styles.nameRow}>
          <Text numberOfLines={1} style={styles.name}>
            {community.name}
          </Text>
          {community.isOfficial ? (
            <BadgeCheck size={16} color="#FFFFFF" fill={FIELD.FOREST} />
          ) : null}
        </View>
        {community.description ? (
          <Text numberOfLines={2} style={styles.description}>
            {community.description}
          </Text>
        ) : null}
        <Text style={styles.members}>
          {t('communities.members', { total: formatCount(community.membersCount) })}
        </Text>
      </View>

      {onJoin ? (
        <Pressable
          onPress={onJoin}
          disabled={joining}
          style={styles.join}
          accessibilityRole="button"
        >
          {joining ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.joinText}>{t('communities.join')}</Text>
          )}
        </Pressable>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  icon: {
    backgroundColor: FIELD.SPROUT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  pressed: { backgroundColor: '#EEF2F6' },
  text: { flex: 1, gap: 2 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  name: { flexShrink: 1, fontSize: rf(14.5), fontWeight: '700', color: FIELD.INK },
  description: { fontSize: rf(12), lineHeight: rf(17), color: FIELD.BARK },
  members: { fontSize: rf(11.5), fontWeight: '600', color: FIELD.FOREST },
  join: {
    minWidth: 64,
    height: 34,
    paddingHorizontal: 14,
    borderRadius: 17,
    backgroundColor: FIELD.FOREST,
    alignItems: 'center',
    justifyContent: 'center',
  },
  joinText: { fontSize: rf(13), fontWeight: '700', color: '#FFFFFF' },
});
