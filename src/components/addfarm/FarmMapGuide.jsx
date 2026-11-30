/*
 * First-farm help for the map screen: a three-step intro card, then a
 * one-line hint that follows the user's progress.
 */
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Check, MousePointerClick, Search, X } from 'lucide-react-native';

const STEPS = [
  { Icon: Search, key: 'find' },
  { Icon: MousePointerClick, key: 'mark' },
  { Icon: Check, key: 'review' },
];

export function FarmMapGuideCard({ onClose, style }) {
  const { t } = useTranslation();

  return (
    <View style={[styles.card, style]}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>{t('mapFarm.guide_title')}</Text>

        <TouchableOpacity
          style={styles.close}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t('mapFarm.guide_close')}
        >
          <X size={18} color="#64748B" />
        </TouchableOpacity>
      </View>

      {STEPS.map(({ Icon, key }, index) => (
        <View key={key} style={styles.step}>
          <View style={styles.stepIcon}>
            <Icon size={19} color="#075A53" strokeWidth={2.4} />
          </View>

          <View style={styles.stepText}>
            <Text style={styles.stepTitle}>
              {index + 1}. {t(`mapFarm.guide_${key}_title`)}
            </Text>
            <Text style={styles.stepDesc}>
              {t(`mapFarm.guide_${key}_desc`)}
            </Text>
          </View>
        </View>
      ))}

      <TouchableOpacity
        activeOpacity={0.9}
        style={styles.start}
        onPress={onClose}
      >
        <Text style={styles.startText}>{t('mapFarm.guide_start')}</Text>
      </TouchableOpacity>
    </View>
  );
}

export function FarmMapHint({ drawing, pointCount, minPoints, style }) {
  const { t } = useTranslation();

  const key =
    !drawing && pointCount === 0
      ? 'hint_add'
      : pointCount === 0
      ? 'hint_first'
      : pointCount < minPoints
      ? 'hint_next'
      : 'hint_done';

  return (
    <View style={[styles.hintRow, style]} pointerEvents="none">
      <View style={styles.hint}>
        <Text style={styles.hintText}>{t(`mapFarm.${key}`)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    left: 14,
    right: 14,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    padding: 18,
    elevation: 10,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardTitle: {
    flex: 1,
    fontSize: 18,
    color: '#111827',
    fontWeight: '900',
  },
  close: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  step: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: '#E8F8EE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: {
    flex: 1,
    marginLeft: 12,
  },
  stepTitle: {
    fontSize: 14,
    color: '#111827',
    fontWeight: '800',
  },
  stepDesc: {
    marginTop: 2,
    fontSize: 12.5,
    lineHeight: 18,
    color: '#64748B',
    fontWeight: '500',
  },
  start: {
    marginTop: 18,
    minHeight: 50,
    borderRadius: 15,
    backgroundColor: '#075A53',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  startText: {
    fontSize: 15,
    color: '#FFFFFF',
    fontWeight: '900',
  },
  hintRow: {
    position: 'absolute',
    left: 14,
    right: 14,
    alignItems: 'center',
  },
  hint: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: 'rgba(15,23,42,.78)',
  },
  hintText: {
    fontSize: 13,
    color: '#FFFFFF',
    fontWeight: '700',
    textAlign: 'center',
  },
});
