import React, {useState} from 'react';
import {
  Image,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import {useTranslation} from 'react-i18next';
import {hasChosenLanguage} from '../../utils/languageUtils';

const HERO = require('../../assets/images/onboard2.png');
const HERO_RATIO = 1379 / 1141; // height / width of onboard2.png

const GREEN = '#159447';
const DARK = '#1F2937';
const GRAY = '#6B7280';

// Large system font sizes must never push the layout past the screen height.
// Cap the scaling, and let the title/description shrink to fit their lines.
const MAX_SCALE = 1.25;

const OnboardingScreen = ({navigation}) => {
  const {t} = useTranslation();
  const insets = useSafeAreaInsets();
  const {width, height} = useWindowDimensions();
  const [hero, setHero] = useState({w: 0, h: 0});

  const compact = height < 700;
  const tiny = height < 600;

  // "Cover" the hero area with the image, anchored to the bottom so the
  // image's white wave flows straight into the white content panel.
  const scale = Math.max(hero.w / 1141, hero.h / 1379, width / 1141);
  const imgW = 1141 * scale;
  const imgH = imgW * HERO_RATIO;

  // Like CropGen, a language is always picked before the first login
  const goToLogin = async () => {
    if (await hasChosenLanguage()) {
      navigation.replace('Login');
      return;
    }
    navigation.replace('language', {redirectTo: 'Login'});
  };

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor="transparent"
        translucent
      />

      <View
        style={styles.hero}
        onLayout={e => {
          const {width: w, height: h} = e.nativeEvent.layout;
          if (w !== hero.w || h !== hero.h) {
            setHero({w, h});
          }
        }}>
        {hero.h > 0 && (
          <Image
            source={HERO}
            resizeMode="cover"
            style={{
              position: 'absolute',
              bottom: 0,
              left: (hero.w - imgW) / 2,
              width: imgW,
              height: imgH,
            }}
          />
        )}
      </View>

      <View
        style={[
          styles.panel,
          {
            paddingBottom: Math.max(insets.bottom, 12) + (compact ? 8 : 16),
            paddingHorizontal: width < 360 ? 20 : 24,
          },
        ]}>
        <View style={[styles.label, compact && styles.labelCompact]}>
          <View style={styles.labelDot} />
          <Text
            style={styles.labelText}
            numberOfLines={1}
            maxFontSizeMultiplier={1.15}>
            {t('onboarding.label')}
          </Text>
        </View>

        <Text
          style={[styles.title, compact && styles.titleCompact, tiny && styles.titleTiny]}
          numberOfLines={2}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          maxFontSizeMultiplier={MAX_SCALE}>
          {t('onboarding.title_line1')}{' '}
          <Text style={styles.highlight}>{t('onboarding.title_line2')}</Text>
        </Text>

        <Text
          style={[styles.description, compact && styles.descriptionCompact]}
          numberOfLines={tiny ? 2 : 3}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
          maxFontSizeMultiplier={MAX_SCALE}>
          {t('onboarding.description')}
        </Text>

        <TouchableOpacity
          activeOpacity={0.88}
          style={[styles.buttonWrap, compact && styles.buttonWrapCompact]}
          onPress={() => navigation.replace('language', {redirectTo: 'Login'})}>
          <LinearGradient
            colors={['#118A3B', '#2AD56D']}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 0}}
            style={[styles.button, compact && styles.buttonCompact]}>
            <Text
              style={styles.buttonText}
              numberOfLines={1}
              adjustsFontSizeToFit
              maxFontSizeMultiplier={1.2}>
              {t('onboarding.get_started')}
            </Text>
            <View style={styles.arrowWrap}>
              <Text style={styles.arrow} allowFontScaling={false}>
                →
              </Text>
            </View>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={goToLogin}
          hitSlop={{top: 8, bottom: 8, left: 16, right: 16}}>
          <Text
            style={[styles.loginText, compact && styles.loginTextCompact]}
            numberOfLines={1}
            adjustsFontSizeToFit
            maxFontSizeMultiplier={1.2}>
            {t('onboarding.have_account')}{' '}
            <Text style={styles.loginGreen}>{t('onboarding.login')}</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#FFFFFF', overflow: 'hidden'},

  // Takes all space the panel doesn't need; shrinks first on small screens
  // or with large fonts, so the screen never needs to scroll.
  hero: {flex: 1, minHeight: 0, overflow: 'hidden', backgroundColor: '#DCEFFB'},

  panel: {
    flexShrink: 0,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },

  label: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EAFBF0',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 12,
  },
  labelCompact: {marginBottom: 8, paddingVertical: 5},
  labelDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#2AD56D',
    marginRight: 6,
  },
  labelText: {color: GREEN, fontSize: 11, fontWeight: '800', letterSpacing: 0.8},

  title: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '900',
    color: DARK,
    textAlign: 'center',
  },
  titleCompact: {fontSize: 26, lineHeight: 32},
  titleTiny: {fontSize: 23, lineHeight: 28},
  highlight: {color: GREEN},

  description: {
    marginTop: 10,
    fontSize: 15,
    lineHeight: 22,
    color: GRAY,
    textAlign: 'center',
  },
  descriptionCompact: {marginTop: 6, fontSize: 14, lineHeight: 20},

  buttonWrap: {alignSelf: 'stretch', marginTop: 24},
  buttonWrapCompact: {marginTop: 16},
  button: {
    height: 56,
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    shadowColor: GREEN,
    shadowOpacity: 0.24,
    shadowRadius: 16,
    shadowOffset: {width: 0, height: 8},
    elevation: 6,
  },
  buttonCompact: {height: 50, borderRadius: 16},
  buttonText: {color: '#FFFFFF', fontSize: 17, fontWeight: '800', flexShrink: 1},
  arrowWrap: {
    marginLeft: 10,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrow: {color: '#FFFFFF', fontSize: 18, fontWeight: '700', marginTop: -1},

  loginText: {
    marginTop: 16,
    textAlign: 'center',
    color: '#94A3B8',
    fontSize: 14,
    fontWeight: '500',
  },
  loginTextCompact: {marginTop: 12},
  loginGreen: {color: GREEN, fontWeight: '800'},
});

export default OnboardingScreen;
