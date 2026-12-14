import { useTranslation } from 'react-i18next';
import React from 'react';
import {
  Dimensions,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {
  ChevronRight,
  CloudRain,
  Droplets,
  LocateFixed,
  MapPin,
  RefreshCw,
  Wind,
} from 'lucide-react-native';
import {useNavigation} from '@react-navigation/native';

import useLocalWeather from '../weather/useLocalWeather';
import AnimatedWeatherArt from '../weather/AnimatedWeatherArt';
import {artKindFor} from '../weather/WeatherArt';
import {Skeleton} from '../weather/WeatherParts';
import {conditionsLabel, round} from '../../utils/weatherFormat';

const {width} = Dimensions.get('window');

const rf = size => {
  const scale = width / 390;
  return Math.max(size - 2, Math.min(size * scale, size + 2));
};

const DARK = '#0F172A';
const MUTED = '#64748B';
const GREEN = '#15803D';
const LINE = '#DDEBE2';

// strip colours follow the sky; all dark enough for white text
const FAIR = ['#0B5D2E', '#15803D', '#0F8A7A'];
const DULL = ['#1E3A4C', '#2F5D73', '#3F7C8C'];
const NIGHT = ['#111C3A', '#1E2F5C', '#2C4A74'];

const SKY = {
  sun: FAIR,
  sunCloud: FAIR,
  wind: FAIR,
  moon: NIGHT,
  moonCloud: NIGHT,
  cloud: DULL,
  rain: DULL,
  storm: DULL,
  snow: DULL,
  fog: DULL,
};

/*
 * Today's weather as a slim coloured strap: illustration, temperature,
 * conditions and place on top, rain, humidity and wind underneath.
 * Tapping opens the Weather screen.
 */
export default function WeatherCard() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const {data, status, error, place, locationLoading, locationMissing, refresh} =
    useLocalWeather();

  const current = data?.current;
  const today = data?.days?.[0];

  /* LOADING: shapes only, no text */

  if (
    !current &&
    (locationLoading ||
      (!locationMissing && (status === 'loading' || status === 'idle')))
  ) {
    return (
      <View style={styles.strip}>
        <Skeleton style={styles.skelArt} />
        <View style={styles.flex}>
          <Skeleton style={styles.skelLine} />
          <Skeleton style={styles.skelLineShort} />
        </View>
      </View>
    );
  }

  /* NO LOCATION / ERROR */

  if (!current) {
    return (
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={refresh}
        style={styles.strip}>
        <View style={styles.messageIcon}>
          {locationMissing ? (
            <LocateFixed size={20} color={GREEN} />
          ) : (
            <RefreshCw size={18} color={GREEN} />
          )}
        </View>
        <View style={styles.flex}>
          <Text style={styles.messageTitle}>
            {locationMissing
              ? t('weather.turn_on_location')
              : t('weather.not_available')}
          </Text>
          <Text style={styles.messageText} numberOfLines={2}>
            {locationMissing
              ? t('weather.tap_to_see')
              : error || t('common.tap_to_retry')}
          </Text>
        </View>
      </TouchableOpacity>
    );
  }

  /* WEATHER */

  const details = [
    {
      Icon: CloudRain,
      color: '#BAE6FD',
      label: t('weather.rain'),
      value: `${round(today?.precipprob) ?? 0}%`,
    },
    {
      Icon: Droplets,
      color: '#A7F3D0',
      label: t('weather.humidity'),
      value: `${round(current.humidity) ?? '--'}%`,
    },
    {
      Icon: Wind,
      color: '#FDE68A',
      label: t('weather.wind'),
      value: t('units.kmh_value', {n: round(current.windspeed) ?? '--'}),
    },
  ];

  const kind = artKindFor(current.icon, current.conditions);

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={() => navigation.navigate('Weather')}
      style={styles.shadow}
      accessibilityRole="button"
      accessibilityLabel={[
        t('weather.open_weather'),
        `${round(current.temp) ?? '--'}°C`,
        conditionsLabel(current.conditions),
        place,
        ...details.map(item => `${item.label} ${item.value}`),
      ].join(', ')}>
      <LinearGradient
        colors={SKY[kind] || FAIR}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 1}}
        style={styles.card}>
        {/* soft rings for depth */}
        <View style={styles.ringLarge} />
        <View style={styles.ringSmall} />

        <View style={styles.nowRow}>
          <View style={styles.artBubble}>
            <AnimatedWeatherArt kind={kind} size={42} />
          </View>
          <Text style={styles.temp}>{round(current.temp) ?? '--'}°</Text>
          <View style={styles.flex}>
            <Text style={styles.condition} numberOfLines={1}>
              {conditionsLabel(current.conditions)}
            </Text>
            <View style={styles.placeRow}>
              <MapPin size={11} color="#D1FAE5" strokeWidth={2.6} />
              <Text style={styles.place} numberOfLines={1}>
                {place}
              </Text>
            </View>
          </View>
          <View style={styles.open}>
            <ChevronRight size={16} color="#FFFFFF" strokeWidth={2.8} />
          </View>
        </View>

        <View style={styles.details}>
          {details.map(({Icon, color, label, value}, index) => (
            <React.Fragment key={label}>
              {index > 0 && <View style={styles.divider} />}
              <View style={styles.detail}>
                <Icon size={13} color={color} strokeWidth={2.5} />
                <Text
                  style={styles.detailValue}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}>
                  {value}
                  <Text style={styles.detailLabel}> {label}</Text>
                </Text>
              </View>
            </React.Fragment>
          ))}
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  flex: {flex: 1},
  strip: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 16,
    borderWidth: 1.2,
    borderColor: LINE,
    backgroundColor: '#FFFFFF',
  },
  shadow: {
    borderRadius: 20,
    backgroundColor: '#15803D',
    shadowColor: '#0B3D22',
    shadowOpacity: 0.22,
    shadowRadius: 12,
    shadowOffset: {width: 0, height: 6},
    elevation: 5,
  },
  card: {
    borderRadius: 20,
    overflow: 'hidden',
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 9,
  },
  ringLarge: {
    position: 'absolute',
    top: -62,
    right: -34,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  ringSmall: {
    position: 'absolute',
    top: -30,
    right: 56,
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  nowRow: {flexDirection: 'row', alignItems: 'center', gap: 10},
  artBubble: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.94)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  temp: {
    fontSize: rf(34),
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -1.2,
  },
  condition: {fontSize: rf(14), fontWeight: '900', color: '#FFFFFF'},
  placeRow: {flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3},
  place: {flexShrink: 1, fontSize: rf(11.5), fontWeight: '700', color: '#D1FAE5'},
  open: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  details: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 9,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  detail: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 4,
  },
  divider: {width: 1, height: 16, backgroundColor: 'rgba(255,255,255,0.25)'},
  detailValue: {
    flexShrink: 1,
    fontSize: rf(11.5),
    fontWeight: '900',
    color: '#FFFFFF',
  },
  detailLabel: {fontWeight: '600', color: 'rgba(255,255,255,0.78)'},

  skelArt: {width: 40, height: 40, borderRadius: 20},
  skelLine: {width: '70%', height: 12, borderRadius: 6},
  skelLineShort: {width: '45%', height: 10, borderRadius: 5, marginTop: 8},

  messageIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  messageTitle: {fontSize: rf(13.5), color: DARK, fontWeight: '900'},
  messageText: {
    marginTop: 2,
    fontSize: rf(11.5),
    color: MUTED,
    fontWeight: '600',
  },
});
