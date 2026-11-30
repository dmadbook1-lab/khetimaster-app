import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { MapPin, Search, X } from 'lucide-react-native';

import {
  createSessionToken,
  fetchPlaceLocation,
  fetchPlaceSuggestions,
} from '../../api/placesApi';

const MIN_CHARS = 2;
const DEBOUNCE_MS = 300;

export default function PlaceSearchBar({
  origin,
  onSelectPlace,
  onClear,
  onFocus,
  style,
}) {
  const { t, i18n } = useTranslation();
  const language = (i18n.language || 'en').split('-')[0];

  const inputRef = useRef(null);
  const sessionRef = useRef(null);
  const originRef = useRef(origin);
  originRef.current = origin;

  const [query, setQuery] = useState('');
  // True only while the user is typing; false after a result is picked.
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState([]);
  const [status, setStatus] = useState('idle'); // idle | loading | done | error

  useEffect(() => {
    const input = query.trim();

    if (!searching || input.length < MIN_CHARS) {
      setResults([]);
      setStatus('idle');
      return undefined;
    }

    // Aborting on cleanup stops an older response replacing a newer one.
    const controller = new AbortController();
    setStatus('loading');

    const timer = setTimeout(async () => {
      try {
        if (!sessionRef.current) {
          sessionRef.current = createSessionToken();
        }

        const suggestions = await fetchPlaceSuggestions({
          input,
          sessionToken: sessionRef.current,
          language,
          origin: originRef.current,
          signal: controller.signal,
        });

        if (!controller.signal.aborted) {
          setResults(suggestions);
          setStatus('done');
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          console.log('[PlaceSearch] Autocomplete error:', error.message);
          setResults([]);
          setStatus('error');
        }
      }
    }, DEBOUNCE_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, searching, language]);

  const handleChange = text => {
    setQuery(text);
    setSearching(true);
  };

  const handleClear = () => {
    setQuery('');
    setSearching(false);
    onClear?.();
  };

  const handleSelect = async result => {
    const sessionToken = sessionRef.current || createSessionToken();
    sessionRef.current = null;

    Keyboard.dismiss();
    inputRef.current?.blur();
    setSearching(false);
    setQuery(result.title);

    try {
      const place = await fetchPlaceLocation({
        placeId: result.placeId,
        sessionToken,
        language,
      });

      onSelectPlace(place);
    } catch (error) {
      console.log('[PlaceSearch] Details error:', error.message);
      setStatus('error');
    }
  };

  const message =
    status === 'error'
      ? t('mapFarm.search_failed')
      : status === 'done' && results.length === 0
      ? t('mapFarm.search_no_results')
      : null;

  return (
    <View style={[styles.wrapper, style]}>
      <View style={styles.inputRow}>
        <Search size={18} color="#075A53" />

        <TextInput
          ref={inputRef}
          style={styles.input}
          value={query}
          onChangeText={handleChange}
          onFocus={onFocus}
          placeholder={t('mapFarm.search_placeholder')}
          placeholderTextColor="#94A3B8"
          returnKeyType="search"
          autoCorrect={false}
          onSubmitEditing={() => {
            if (searching && results.length > 0) {
              handleSelect(results[0]);
            }
          }}
        />

        {status === 'loading' && (
          <ActivityIndicator size="small" color="#075A53" />
        )}

        {query.length > 0 && (
          <TouchableOpacity
            style={styles.clearButton}
            onPress={handleClear}
            accessibilityRole="button"
            accessibilityLabel={t('mapFarm.search_clear')}
          >
            <X size={18} color="#94A3B8" />
          </TouchableOpacity>
        )}
      </View>

      {(results.length > 0 || message) && (
        <View style={styles.dropdown}>
          <ScrollView
            style={styles.list}
            keyboardShouldPersistTaps="handled"
          >
            {results.map(result => (
              <TouchableOpacity
                key={result.placeId}
                style={styles.row}
                onPress={() => handleSelect(result)}
              >
                <MapPin size={17} color="#64748B" />

                <View style={styles.rowText}>
                  <Text style={styles.title} numberOfLines={1}>
                    {result.title}
                  </Text>

                  {!!result.subtitle && (
                    <Text style={styles.subtitle} numberOfLines={1}>
                      {result.subtitle}
                    </Text>
                  )}
                </View>
              </TouchableOpacity>
            ))}

            {!!message && <Text style={styles.message}>{message}</Text>}
          </ScrollView>

          {/* Google requires attribution when results are not on a Google Map. */}
          {results.length > 0 && (
            <Text style={styles.attribution}>Powered by Google</Text>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    top: 14,
    left: 14,
    right: 14,
    zIndex: 20,
  },
  inputRow: {
    height: 50,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 14,
    paddingRight: 8,
    elevation: 9,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  input: {
    flex: 1,
    height: '100%',
    marginLeft: 10,
    paddingVertical: 0,
    fontSize: 14,
    color: '#111827',
    fontWeight: '600',
  },
  clearButton: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropdown: {
    marginTop: 6,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    elevation: 10,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  list: {
    maxHeight: 240,
  },
  row: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E2E8F0',
  },
  rowText: {
    flex: 1,
    marginLeft: 10,
  },
  title: {
    fontSize: 14,
    color: '#111827',
    fontWeight: '800',
  },
  subtitle: {
    marginTop: 2,
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  message: {
    padding: 14,
    fontSize: 13,
    color: '#64748B',
    fontWeight: '600',
  },
  attribution: {
    alignSelf: 'flex-end',
    paddingHorizontal: 14,
    paddingVertical: 7,
    fontSize: 11,
    color: '#5E5E5E',
  },
});
