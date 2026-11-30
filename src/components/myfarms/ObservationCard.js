import { useTranslation } from 'react-i18next';
import React from 'react';

import {
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {CalendarDays} from 'lucide-react-native';
import TintedCard, {SectionIcon} from '../common/TintedCard';

const GREEN = '#16883E';
const TEXT = '#142018';
const MUTED = '#728078';

export default function ObservationCard({
  selectedDate,
  selectedIndex,
  formatDate,
}) {
  const { t } = useTranslation();
  return (
    <TintedCard tone="purple" style={styles.row}>
      <View style={styles.left}>
        <SectionIcon tone="purple" icon={CalendarDays} />

        <View>
          <Text style={styles.label}>
            {t('farms.current_observation')}
          </Text>

          <Text style={styles.date}>
            {selectedDate
              ? formatDate(selectedDate)
              : t('farms.waiting_satellite_date')}
          </Text>
        </View>
      </View>

      <View style={styles.index}>
        <Text style={styles.indexLabel}>
          {t('observationCard.index')}
        </Text>

        <Text style={styles.indexValue}>
          {selectedIndex || '--'}
        </Text>
      </View>
    </TintedCard>
  );
}

const styles = StyleSheet.create({
  row: {
    marginTop: 12,
    padding: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  left: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },

  label: {
    color: GREEN,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 0.8,
  },

  date: {
    color: TEXT,
    fontSize: 12,
    fontWeight: '800',
    marginTop: 2,
  },

  index: {
    alignItems: 'flex-end',
  },

  indexLabel: {
    color: MUTED,
    fontSize: 8,
    fontWeight: '800',
  },

  indexValue: {
    color: GREEN,
    fontSize: 15,
    fontWeight: '900',
    marginTop: 1,
  },
});