import { useTranslation } from 'react-i18next';
import React, {useMemo, useState} from 'react';

import {
  Image,
  LayoutAnimation,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  UIManager,
  View,
} from 'react-native';

import LinearGradient from 'react-native-linear-gradient';
import {Check, ChevronRight, ClipboardList} from 'lucide-react-native';

import {
  ACTIVITY_UI,
  COLORS,
  FALLBACK_ACTIVITY_UI,
  PROGRESS_STEPS,
  describeProduct,
  splitActivityDetails,
} from './advisoryTheme';
import TintedCard, {SectionIcon} from '../common/TintedCard';

if (
  Platform.OS === 'android' &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// artwork and colours of each activity card
const CARD_UI = {
  SPRAY: {
    art: require('../../assets/advisory/spray.jpg'),
    colors: ['#E9DEFF', '#F7F3FF'],
    main: '#6D3FD6',
    tagBg: '#DCCBFF',
  },
  FERTIGATION: {
    art: require('../../assets/advisory/fertigation.jpg'),
    colors: ['#D9F5DC', '#F2FBF2'],
    main: '#1B8A2F',
    tagBg: '#C2EEC7',
  },
  IRRIGATION: {
    art: require('../../assets/advisory/irrigation.jpg'),
    colors: ['#D5ECFF', '#F0F8FF'],
    main: '#1479D6',
    tagBg: '#BFE0FF',
  },
  WEATHER: {
    art: require('../../assets/advisory/weather.jpg'),
    colors: ['#FFE3D3', '#FFF5EF'],
    main: '#E8640C',
    tagBg: '#FFCFC8',
    tagText: '#C62828',
  },
  CROP_RISK: {
    art: require('../../assets/advisory/crop-risk.jpg'),
    colors: ['#FFF0BF', '#FFFBEA'],
    main: '#D99A00',
    tagBg: '#FFE38F',
    tagText: '#8A5A00',
  },
  MONITORING: {
    art: require('../../assets/advisory/monitoring.jpg'),
    colors: ['#E6DCFF', '#F6F3FF'],
    main: '#6B35D1',
    tagBg: '#D8C8FF',
  },
  CARBON_TRACKING: {
    art: require('../../assets/advisory/carbon.jpg'),
    colors: ['#D6F6E0', '#F1FCF4'],
    main: '#168A3A',
    tagBg: '#BDEFCC',
  },
};

const FALLBACK_CARD_UI = {
  art: null,
  colors: ['#E8EDF2', '#F8FAFC'],
  main: '#475569',
  tagBg: '#D8E0E8',
};

const PROGRESS_ORDER = PROGRESS_STEPS.map(step => step.key);

/*
|--------------------------------------------------------------------------
| PROGRESS STEPPER
|--------------------------------------------------------------------------
*/

function ProgressStepper({value, color, saving, onChange}) {
  const reached = PROGRESS_ORDER.indexOf(value);

  return (
    <View style={styles.stepper}>
      {PROGRESS_STEPS.map((step, index) => {
        const active = index <= reached;

        return (
          <TouchableOpacity
            key={step.key}
            activeOpacity={0.8}
            disabled={saving}
            onPress={() => onChange(step.key)}
            style={[
              styles.stepButton,
              active && {backgroundColor: color, borderColor: color},
              saving && styles.stepSaving,
            ]}>
            {active && index === reached ? (
              <Check size={11} color="#FFFFFF" strokeWidth={3} />
            ) : null}

            <Text style={[styles.stepText, active && styles.stepTextActive]}>
              {step.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

/*
|--------------------------------------------------------------------------
| ACTIVITY ROW
|--------------------------------------------------------------------------
*/

function ActivityRow({activity, expanded, onToggle, saving, onProgress, temperature}) {
  const {t} = useTranslation();
  const ui = ACTIVITY_UI[activity.type] || {
    ...FALLBACK_ACTIVITY_UI,
    tag: activity.type,
  };
  const card = CARD_UI[activity.type] || FALLBACK_CARD_UI;
  const Icon = ui.icon;
  const done = activity.progress === 'completed';
  const isWeather = activity.type === 'WEATHER';
  const hasTemperature =
    temperature !== null &&
    temperature !== undefined &&
    Number.isFinite(Number(temperature));

  const {products, rows} = useMemo(
    () => splitActivityDetails(activity.details),
    [activity.details],
  );

  return (
    <LinearGradient
      colors={card.colors}
      start={{x: 0, y: 0}}
      end={{x: 1, y: 1}}
      style={[styles.activity, {shadowColor: card.main}]}>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityState={{expanded}}
        activeOpacity={0.8}
        onPress={onToggle}
        style={styles.activityHead}>
        <View style={styles.art}>
          {card.art ? (
            <Image
              source={card.art}
              style={isWeather ? styles.weatherImage : styles.artImage}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.artFallback}>
              <Icon size={32} color={card.main} strokeWidth={2} />
            </View>
          )}

          {isWeather ? (
            <View style={styles.temperature}>
              {hasTemperature ? (
                <Text style={styles.temperatureText}>
                  {Number(temperature).toFixed(1)}°C
                </Text>
              ) : (
                <Icon size={16} color="#FFFFFF" strokeWidth={2.4} />
              )}
            </View>
          ) : null}

          {done ? (
            <View style={styles.doneBadge}>
              <Check size={12} color="#FFFFFF" strokeWidth={3.5} />
            </View>
          ) : null}
        </View>

        <View style={styles.rowText}>
          <View style={styles.rowTitleLine}>
            <Text style={[styles.rowTitle, done && styles.rowTitleDone]}>
              {activity.title}
            </Text>

            <View style={[styles.tag, {backgroundColor: card.tagBg}]}>
              <Text style={[styles.tagText, {color: card.tagText || card.main}]}>
                {ui.tag}
              </Text>
            </View>
          </View>

          <Text style={styles.rowMessage} numberOfLines={expanded ? undefined : 2}>
            {activity.message}
          </Text>
        </View>

        <View style={[styles.arrow, {backgroundColor: card.main}]}>
          <ChevronRight
            size={20}
            color="#FFFFFF"
            strokeWidth={3}
            style={expanded ? styles.arrowOpen : undefined}
          />
        </View>
      </TouchableOpacity>

      {expanded ? (
        <View style={styles.expanded}>
          {products.length ? (
            <View style={styles.products}>
              {products.map((product, index) => (
                <View
                  key={`${product?.name || index}`}
                  style={[styles.product, {borderLeftColor: card.main}]}>
                  <Text style={styles.productName}>
                    {describeProduct(product)}
                  </Text>

                  {product?.purpose || product?.method ? (
                    <Text style={styles.productMeta}>
                      {[product.purpose, product.method].filter(Boolean).join(' · ')}
                    </Text>
                  ) : null}

                  {product?.totalKgFarm != null ? (
                    <Text style={[styles.productTotal, {color: card.main}]}>
                      {t('activityPlanCard.kgForWholeFarm', {totalKgFarm: product.totalKgFarm})}
                    </Text>
                  ) : null}
                </View>
              ))}
            </View>
          ) : null}

          {rows.map(row => (
            <View key={row.key} style={styles.detailRow}>
              <Text style={styles.detailLabel}>{row.label}</Text>

              {row.values.length === 1 ? (
                <Text style={styles.detailValue}>{row.values[0]}</Text>
              ) : (
                row.values.map((value, index) => (
                  <View key={index} style={styles.bulletLine}>
                    <View style={[styles.bullet, {backgroundColor: card.main}]} />

                    <Text style={styles.detailValue}>{value}</Text>
                  </View>
                ))
              )}
            </View>
          ))}

          <Text style={styles.trackLabel}>{t('advisory.track_task')}</Text>

          <ProgressStepper
            value={activity.progress}
            color={card.main}
            saving={saving}
            onChange={onProgress}
          />
        </View>
      ) : null}
    </LinearGradient>
  );
}

/*
|--------------------------------------------------------------------------
| CARD
|--------------------------------------------------------------------------
*/

export default function ActivityPlanCard({
  activities = [],
  progressSaving = {},
  onProgress,
  temperature,
}) {
  const { t } = useTranslation();
  const [expandedType, setExpandedType] = useState(null);

  const completed = activities.filter(a => a.progress === 'completed').length;
  const percent = activities.length
    ? Math.round((completed / activities.length) * 100)
    : 0;

  if (!activities.length) {
    return null;
  }

  const toggle = type => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedType(current => (current === type ? null : type));
  };

  return (
    <View>
      <TintedCard tone="blue">
      <View style={styles.header}>
        <SectionIcon tone="blue" icon={ClipboardList} />

        <View style={styles.headerText}>
          <Text style={styles.title}>{t('advisory.field_plan')}</Text>

          <Text style={styles.subtitle}>
            {t('advisory.tasks_done', {done: completed, total: activities.length})}
          </Text>
        </View>

        <View style={styles.progressPill}>
          <Text style={styles.progressPillText}>{percent}%</Text>
        </View>
      </View>

      <View style={styles.planTrack}>
        <View style={[styles.planFill, {width: `${percent}%`}]} />
      </View>
      </TintedCard>

      {activities.map((activity, index) => (
        <ActivityRow
          key={`${activity.type}-${index}`}
          activity={activity}
          expanded={expandedType === activity.type}
          onToggle={() => toggle(activity.type)}
          saving={Boolean(progressSaving[activity.type])}
          onProgress={progress => onProgress?.(activity.type, progress)}
          temperature={temperature}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  headerText: {
    flex: 1,
    minWidth: 0,
  },

  title: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '900',
  },

  subtitle: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: '600',
    marginTop: 2,
  },

  progressPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 11,
    backgroundColor: COLORS.forest,
  },

  progressPillText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
  },

  planTrack: {
    height: 5,
    borderRadius: 3,
    backgroundColor: '#FFFFFF',
    marginTop: 14,
    overflow: 'hidden',
  },

  planFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: COLORS.green,
  },

  activity: {
    marginTop: 12,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    shadowOpacity: 0.18,
    shadowRadius: 10,
    shadowOffset: {width: 0, height: 5},
    elevation: 4,
  },

  activityHead: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
  },

  art: {
    width: 94,
    height: 88,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.65)',
    marginRight: 11,
  },

  artImage: {
    width: '100%',
    height: '100%',
  },

  // the weather art is wide: it sits above the live temperature
  weatherImage: {
    width: '100%',
    height: '68%',
  },

  artFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  temperature: {
    position: 'absolute',
    left: 6,
    right: 6,
    bottom: 6,
    height: 25,
    borderRadius: 13,
    backgroundColor: '#8A5426',
    alignItems: 'center',
    justifyContent: 'center',
  },

  temperatureText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
  },

  doneBadge: {
    position: 'absolute',
    left: 5,
    top: 5,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#16883E',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },

  rowText: {
    flex: 1,
    minWidth: 0,
    marginRight: 8,
  },

  rowTitleLine: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 7,
    rowGap: 3,
  },

  rowTitle: {
    flexShrink: 1,
    color: '#0B1B33',
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '900',
  },

  rowTitleDone: {
    color: COLORS.muted,
    textDecorationLine: 'line-through',
  },

  tag: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 10,
  },

  tagText: {
    fontSize: 10,
    fontWeight: '900',
  },

  rowMessage: {
    color: '#27324A',
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '600',
    marginTop: 4,
  },

  arrow: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },

  arrowOpen: {
    transform: [{rotate: '90deg'}],
  },

  expanded: {
    marginHorizontal: 8,
    marginBottom: 8,
    padding: 12,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.88)',
  },

  products: {
    marginBottom: 6,
  },

  product: {
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: '#F7F9F8',
    borderLeftWidth: 3,
    marginBottom: 6,
  },

  productName: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '800',
  },

  productMeta: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: '600',
    marginTop: 2,
  },

  productTotal: {
    fontSize: 10,
    fontWeight: '800',
    marginTop: 3,
  },

  detailRow: {
    marginBottom: 8,
  },

  detailLabel: {
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.3,
    marginBottom: 2,
  },

  detailValue: {
    flex: 1,
    color: COLORS.text,
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '600',
  },

  bulletLine: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 2,
  },

  bullet: {
    width: 5,
    height: 5,
    borderRadius: 3,
    marginTop: 6,
    marginRight: 7,
  },

  trackLabel: {
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.3,
    marginTop: 4,
    marginBottom: 6,
  },

  stepper: {
    flexDirection: 'row',
  },

  stepButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    marginRight: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#FFFFFF',
  },

  stepSaving: {
    opacity: 0.6,
  },

  stepText: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: '800',
    marginLeft: 3,
  },

  stepTextActive: {
    color: '#FFFFFF',
  },
});
