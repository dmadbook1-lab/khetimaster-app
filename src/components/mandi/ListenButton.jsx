import React, { useEffect } from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import Tts from 'react-native-tts';
import { Volume2 } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import useAppLanguage from '../../translation/useAppLanguage';
import { speechLocaleChain } from '../../utils/speechLocale';
import { MARKET_COLORS as C } from '../market/theme';

const stop = () => {
  try {
    Tts.stop()?.catch?.(() => {});
  } catch {
    // speech engine not ready
  }
};

/*
 * Reads a sentence aloud in the app language, for farmers who would
 * rather hear the price than read it.
 */
export default function ListenButton({ text }) {
  const { t } = useTranslation();
  const language = useAppLanguage();

  useEffect(() => stop, []);

  const speak = async () => {
    try {
      await Tts.getInitStatus();
      stop();
      // the app language's voice, else the closest one the phone has
      for (const locale of speechLocaleChain(language)) {
        try {
          await Tts.setDefaultLanguage(locale);
          break;
        } catch {
          // voice not installed: try the next
        }
      }
      await Tts.setDefaultRate(0.45);
      await Tts.speak(text.replace(/₹\s?/g, `${t('voiceFlow.rupees')} `));
    } catch {
      // no speech engine on this phone
    }
  };

  return (
    <TouchableOpacity
      accessibilityRole="button"
      activeOpacity={0.85}
      onPress={speak}
      style={styles.button}
    >
      <Volume2 size={20} color={C.white} strokeWidth={2.6} />
      <Text style={styles.text}>{t('mandiVisual.listen')}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    minHeight: 42,
    paddingHorizontal: 14,
    borderRadius: 21,
    backgroundColor: C.green,
    elevation: 3,
  },
  text: { color: C.white, fontSize: 13, fontWeight: '900' },
});
