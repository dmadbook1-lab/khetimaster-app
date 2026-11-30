import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import { toDairyFailure } from '../../utils/dairyFormat';

/*
 * Loads data when the screen gains focus and whenever `load` changes, so
 * stock and order status are fresh after coming back. Only the newest
 * request is applied. `load` must be memoised.
 */
export default function useDairyLoad(load) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const request = ++latest.current;
    setState(previous => ({ ...previous, loading: true, error: null }));

    try {
      const data = await load();
      if (request === latest.current) {
        setState({ data, error: null, loading: false });
      }
    } catch (error) {
      if (request === latest.current) {
        setState(previous => ({
          ...previous,
          error: toDairyFailure(error),
          loading: false,
        }));
      }
    }
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  const setData = useCallback(
    data => setState(previous => ({ ...previous, data })),
    [],
  );

  return { ...state, reload, setData };
}
