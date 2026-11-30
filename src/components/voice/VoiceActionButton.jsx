import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { ChevronRight, Mic } from 'lucide-react-native';

const FARMER = require('../../assets/assistant/voice-farmer.jpg');

// bar heights of the sound wave under the label (dp)
const WAVE = [3, 5, 8, 12, 18, 13, 20, 15, 9, 17, 11, 7, 5, 3];

const useLoop = (duration, easing) => {
  const value = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(value, {
        toValue: 1,
        duration,
        easing,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [value, duration, easing]);

  return value;
};

/*
 * The voice assistant bar used on the home screen and every service
 * screen: farmer photo, glowing mic, label with a moving sound wave.
 */
export default function VoiceActionButton({ label, onPress, style }) {
  const pulse = useLoop(1600, Easing.out(Easing.quad));
  const wave = useLoop(1100, Easing.linear);

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={label}
      activeOpacity={0.9}
      onPress={onPress}
      style={[styles.wrap, style]}
    >
      <LinearGradient
        colors={['#0B4A1F', '#12702C', '#0A5223']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.bar}
      >
        <View style={styles.micBox}>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.micPulse,
              {
                opacity: pulse.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.5, 0],
                }),
                transform: [
                  {
                    scale: pulse.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1, 1.35],
                    }),
                  },
                ],
              },
            ]}
          />
          <View style={styles.mic}>
            <Mic size={22} color="#FFFFFF" strokeWidth={2.6} />
          </View>
        </View>

        <View style={styles.middle}>
          <Text
            style={styles.text}
            numberOfLines={2}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
          >
            {label}
          </Text>

          <View style={styles.wave} pointerEvents="none">
            {WAVE.map((height, index) => {
              // each bar peaks at its own moment, so the wave travels
              const peak = 0.1 + ((index % 5) / 5) * 0.8;

              return (
                <Animated.View
                  key={index}
                  style={[
                    styles.waveBar,
                    {
                      height,
                      transform: [
                        {
                          scaleY: wave.interpolate({
                            inputRange: [0, peak, 1],
                            outputRange: [0.55, 1, 0.55],
                          }),
                        },
                      ],
                    },
                  ]}
                />
              );
            })}
          </View>
        </View>

        <View style={styles.arrow}>
          <ChevronRight size={20} color="#FFFFFF" strokeWidth={3} />
        </View>
      </LinearGradient>

      <View style={styles.photoRing} pointerEvents="none">
        <Image source={FARMER} style={styles.photo} />
      </View>
    </TouchableOpacity>
  );
}

const PHOTO = 86;

const styles = StyleSheet.create({
  wrap: {
    marginTop: 16,
    height: PHOTO,
    justifyContent: 'center',
  },
  bar: {
    height: 76,
    marginLeft: 6,
    borderRadius: 38,
    borderWidth: 2,
    borderColor: '#A3E635',
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: PHOTO + 2,
    paddingRight: 8,
    gap: 8,
    shadowColor: '#14532D',
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 6,
  },
  photoRing: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: PHOTO,
    height: PHOTO,
    borderRadius: PHOTO / 2,
    borderWidth: 3,
    borderColor: '#A3E635',
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    // above the bar's shadow on Android
    elevation: 8,
  },
  photo: { width: '100%', height: '100%', transform: [{ scale: 1.08 }] },
  micBox: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  micPulse: {
    position: 'absolute',
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#A3E635',
  },
  mic: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 2.5,
    borderColor: '#A3E635',
    backgroundColor: '#0F5F27',
    alignItems: 'center',
    justifyContent: 'center',
  },
  middle: { flex: 1, alignItems: 'center' },
  text: {
    color: '#FFFFFF',
    fontSize: 15.5,
    lineHeight: 20,
    fontWeight: '900',
    textAlign: 'center',
  },
  wave: {
    height: 20,
    marginTop: 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  waveBar: { width: 2.5, borderRadius: 2, backgroundColor: '#A3E635' },
  arrow: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#22A447',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
