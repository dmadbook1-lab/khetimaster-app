import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { Crown } from 'lucide-react-native';

import CropPhoto from './CropPhoto';
import { MARKET_COLORS as C } from '../market/theme';
import { formatPerKg, formatQuintal, isPrice } from '../../utils/mandiFormat';

const BAR_MAX = 112;

/*
 * Crop prices side by side: a column per crop with its photo underneath.
 * The tallest column is the highest price.
 * items: [{id, name, category, value, loading}]
 */
export default function CropColumns({ items, onPress }) {
  const prices = items.map(item => item.value).filter(isPrice);
  const top = Math.max(...prices, 1);
  const loading = items.some(item => item.loading);

  return (
    <View style={styles.row}>
      {items.map(item => {
        const has = isPrice(item.value);
        const best =
          !loading && prices.length > 1 && has && item.value === top;

        return (
          <TouchableOpacity
            key={item.id}
            accessibilityRole="button"
            accessibilityLabel={`${item.name} ${
              has ? formatQuintal(item.value) : ''
            }`}
            activeOpacity={0.85}
            onPress={() => onPress(item)}
            style={styles.column}
          >
            <View style={styles.plot}>
              {best && <Crown size={17} color="#E8A20C" fill="#FFD45C" />}
              {item.loading ? (
                <ActivityIndicator size="small" color={C.green} />
              ) : has ? (
                <>
                  <Text
                    style={styles.price}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    maxFontSizeMultiplier={1.1}
                  >
                    {formatQuintal(item.value)}
                  </Text>
                  <LinearGradient
                    colors={
                      best ? ['#4ADE80', '#15803D'] : ['#B7E7C8', '#5DBB82']
                    }
                    style={[
                      styles.bar,
                      { height: Math.max((item.value / top) * BAR_MAX, 12) },
                    ]}
                  />
                </>
              ) : (
                <Text style={styles.none}>–</Text>
              )}
            </View>

            <CropPhoto
              cropId={item.id}
              category={item.category}
              style={[styles.photo, best && styles.photoBest]}
              iconSize={18}
            />
            <Text
              style={styles.name}
              numberOfLines={2}
              maxFontSizeMultiplier={1.1}
            >
              {item.name}
            </Text>
            <Text style={styles.perKg} numberOfLines={1} adjustsFontSizeToFit>
              {has ? formatPerKg(item.value) : ' '}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 5 },
  column: { flex: 1, alignItems: 'center' },
  plot: {
    width: '100%',
    height: BAR_MAX + 38,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  price: {
    fontSize: 12,
    fontWeight: '900',
    color: C.dark,
    marginBottom: 4,
  },
  bar: {
    width: '78%',
    maxWidth: 46,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
  },
  none: { fontSize: 20, fontWeight: '900', color: '#9AA5A0', marginBottom: 8 },
  photo: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    marginTop: 5,
  },
  photoBest: { borderColor: '#E8A20C' },
  name: {
    marginTop: 4,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '900',
    color: C.dark,
    textAlign: 'center',
  },
  perKg: { fontSize: 10, fontWeight: '800', color: C.muted },
});
