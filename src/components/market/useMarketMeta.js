import {useEffect, useMemo} from 'react';
import {useDispatch, useSelector} from 'react-redux';
import {useTranslation} from 'react-i18next';

import {fetchMarketMeta} from '../../redux/slices/marketSlice';

/*
 * Categories, units, conditions and grades from GET /api/market/meta.
 * Loaded once and cached in the store.
 */
export default function useMarketMeta() {
  const dispatch = useDispatch();
  const {meta, metaLoading, metaError} = useSelector(state => state.market);

  useEffect(() => {
    if (!meta.categories.length && !metaLoading && !metaError) {
      dispatch(fetchMarketMeta());
    }
  }, [dispatch, meta.categories.length, metaLoading, metaError]);

  const {t} = useTranslation();

  // livestock categories are translated in the app
  const categories = useMemo(
    () =>
      meta.categories.map(category =>
        category.kind === 'LIVESTOCK'
          ? {
              ...category,
              label: t(`livestock.categories.${category.key}`, {
                defaultValue: category.label,
              }),
            }
          : category,
      ),
    [meta.categories, t],
  );

  const categoryLabels = useMemo(
    () =>
      Object.fromEntries(
        categories.map(category => [category.key, category.label]),
      ),
    [categories],
  );

  return {
    ...meta,
    categories,
    categoryLabels,
    metaLoading,
    metaError,
    retry: () => dispatch(fetchMarketMeta()),
  };
}
