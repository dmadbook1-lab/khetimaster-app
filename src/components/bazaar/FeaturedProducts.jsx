import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { ChevronRight } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import ProductCard from '../agriproducts/ProductCard';
import { getAgriProductsApi } from '../../api/agriApi';
import { AGRI_ROUTES } from '../../constants/agriRoutes';

/* Products the sellers marked as featured; the best sellers otherwise */
export default function FeaturedProducts() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const [products, setProducts] = useState([]);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      (async () => {
        try {
          let result = await getAgriProductsApi({ featured: 'true', limit: 8 });
          if (!result.data.length) {
            result = await getAgriProductsApi({ sort: 'popular', limit: 8 });
          }
          if (active) setProducts(result.data);
        } catch {
          // an extra section: stay hidden when it can't load
        }
      })();

      return () => {
        active = false;
      };
    }, []),
  );

  if (!products.length) return null;

  return (
    <View style={styles.wrapper}>
      <View style={styles.sectionRow}>
        <Text style={styles.sectionTitle}>{t('featuredProducts.featuredProducts')}</Text>
        <TouchableOpacity
          style={styles.viewRow}
          onPress={() => navigation.navigate(AGRI_ROUTES.HOME)}
        >
          <Text style={styles.viewAll}>{t('common.view_all')}</Text>
          <ChevronRight size={16} color="#16883E" strokeWidth={2.6} />
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {products.map(product => (
          <ProductCard
            key={product._id}
            product={product}
            compact
            onPress={() =>
              navigation.navigate(AGRI_ROUTES.PRODUCT, { productId: product._id })
            }
          />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginTop: 28 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 20, color: '#111827', fontWeight: '900', letterSpacing: -0.35 },
  viewRow: { flexDirection: 'row', alignItems: 'center' },
  viewAll: { fontSize: 12, color: '#16883E', fontWeight: '900' },
  row: { marginTop: 14, gap: 12, paddingRight: 24, paddingBottom: 8 },
});
