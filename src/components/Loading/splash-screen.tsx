import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Image,
  Dimensions,
  Easing,
  Platform,
} from 'react-native';
import Svg, { Defs, RadialGradient, Stop, Circle } from 'react-native-svg';
import { rp, rf } from '@/utils/responsive';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const DIAG = Math.sqrt(SCREEN_WIDTH ** 2 + SCREEN_HEIGHT ** 2);
// Evita tamanho 0 no iOS (ex.: ao abrir no TestFlight) que pode causar crash no SVG
const INK_CIRCLE_SIZE_IOS = Math.max(100, Math.min(Math.ceil(DIAG * 2.5), 3500));

function LoadingDots() {
  const d1 = useRef(new Animated.Value(0.4)).current;
  const d2 = useRef(new Animated.Value(0.4)).current;
  const d3 = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const duration = 500;
    const createLoop = (anim: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(anim, {
            toValue: 1,
            duration,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(anim, {
            toValue: 0.4,
            duration,
            easing: Easing.in(Easing.cubic),
            useNativeDriver: true,
          }),
        ])
      );

    const s1 = createLoop(d1, 0);
    const s2 = createLoop(d2, 160);
    const s3 = createLoop(d3, 320);
    s1.start();
    s2.start();
    s3.start();
    return () => {
      s1.stop();
      s2.stop();
      s3.stop();
    };
  }, [d1, d2, d3]);

  return (
    <View style={styles.loadingIndicator}>
      <Animated.View style={[styles.loadingDot, { opacity: d1 }]} />
      <Animated.View style={[styles.loadingDot, { opacity: d2 }]} />
      <Animated.View style={[styles.loadingDot, { opacity: d3 }]} />
    </View>
  );
}

function InkCircle({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
      <Defs>
        <RadialGradient id="ink" cx="50%" cy="50%" r="50%" fx="50%" fy="50%">
          <Stop offset="0%" stopColor="#ee4c58" stopOpacity="1" />
          <Stop offset="60%" stopColor="#ee4c58" stopOpacity="1" />
          <Stop offset="85%" stopColor="#ee4c58" stopOpacity="0.6" />
          <Stop offset="100%" stopColor="#ee4c58" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Circle cx={size / 2} cy={size / 2} r={size / 2} fill="url(#ink)" />
    </Svg>
  );
}

/** No Android o SVG grande gera bitmap e estoura o limite. Usamos View sólida (mesma cor). */
function InkLayerAndroid() {
  return <View style={[StyleSheet.absoluteFill, { backgroundColor: '#ee4c58' }]} />;
}

interface SplashScreenProps {
  onStartExit?: () => void;
  onFinish?: () => void;
}

const INK_WRAPPER_SIZE_ANDROID = Math.max(200, Math.max(SCREEN_WIDTH, SCREEN_HEIGHT) * 2);

export function SplashScreen({ onStartExit, onFinish }: SplashScreenProps) {
  const isIOS = Platform.OS === 'ios';
  const inkWrapperSize = isIOS ? Math.max(100, INK_CIRCLE_SIZE_IOS) : INK_WRAPPER_SIZE_ANDROID;

  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.75)).current;
  const trampoOpacity = useRef(new Animated.Value(0)).current;
  const trampoScale = useRef(new Animated.Value(0.6)).current;
  const trampoTranslateY = useRef(new Animated.Value(12)).current;
  const feitoOpacity = useRef(new Animated.Value(0)).current;
  const feitoScale = useRef(new Animated.Value(0.6)).current;
  const feitoTranslateY = useRef(new Animated.Value(12)).current;
  const lineScaleX = useRef(new Animated.Value(0)).current;
  const dotsOpacity = useRef(new Animated.Value(0)).current;

  const inkScale = useRef(new Animated.Value(1)).current;
  const inkRotate = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const easing = Easing.bezier(0.25, 0.1, 0.25, 1);

    Animated.sequence([
      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 700,
          easing,
          useNativeDriver: true,
        }),
        Animated.timing(logoScale, {
          toValue: 1,
          duration: 700,
          easing: Easing.out(Easing.back(1.2)),
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(160),
      Animated.parallel([
        Animated.timing(trampoOpacity, { toValue: 1, duration: 380, easing, useNativeDriver: true }),
        Animated.timing(trampoScale, { toValue: 1, duration: 380, easing: Easing.out(Easing.back(1.1)), useNativeDriver: true }),
        Animated.timing(trampoTranslateY, { toValue: 0, duration: 380, easing, useNativeDriver: true }),
      ]),
      Animated.delay(100),
      Animated.parallel([
        Animated.timing(feitoOpacity, { toValue: 1, duration: 380, easing, useNativeDriver: true }),
        Animated.timing(feitoScale, { toValue: 1, duration: 380, easing: Easing.out(Easing.back(1.1)), useNativeDriver: true }),
        Animated.timing(feitoTranslateY, { toValue: 0, duration: 380, easing, useNativeDriver: true }),
      ]),
      Animated.delay(80),
      Animated.timing(lineScaleX, { toValue: 1, duration: 350, easing, useNativeDriver: true }),
      Animated.delay(100),
      Animated.timing(dotsOpacity, { toValue: 1, duration: 350, easing, useNativeDriver: true }),
    ]).start();

    const timer = setTimeout(() => {
      onStartExit?.();

      const spiralDuration = 720;
      const spiralEasing = Easing.bezier(0.33, 0.01, 0.2, 1);

      Animated.parallel([
        Animated.timing(inkScale, {
          toValue: 0,
          duration: spiralDuration,
          easing: spiralEasing,
          useNativeDriver: true,
        }),
        Animated.timing(inkRotate, {
          toValue: 1,
          duration: spiralDuration,
          easing: spiralEasing,
          useNativeDriver: true,
        }),
      ]).start(() => onFinish?.());
    }, 2400);

    return () => clearTimeout(timer);
  }, [onStartExit, onFinish, inkScale, inkRotate]);

  const spiralRotate = inkRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '720deg'],
  });

  return (
    <View style={styles.overlay} pointerEvents="box-none">
      <Animated.View
        style={[
          styles.inkWrapper,
          {
            width: inkWrapperSize,
            height: inkWrapperSize,
            borderRadius: inkWrapperSize / 2,
            transform: [
              { scale: inkScale },
              { rotate: spiralRotate },
            ],
          },
        ]}
      >
        {isIOS ? <InkCircle size={INK_CIRCLE_SIZE_IOS} /> : <InkLayerAndroid />}
        <View style={styles.content}>
          <Animated.View
            style={[
              styles.logoContainer,
              {
                opacity: logoOpacity,
                transform: [{ scale: logoScale }],
              },
            ]}
          >
            <Image
              source={require('../../../assets/logo.png')}
              style={styles.logo}
              resizeMode="contain"
            />
          </Animated.View>

          <View style={styles.textWrapper}>
            <View style={styles.textRow}>
              <Animated.View
                style={[
                  styles.wordWrap,
                  {
                    opacity: trampoOpacity,
                    transform: [
                      { scale: trampoScale },
                      { translateY: trampoTranslateY },
                    ],
                  },
                ]}
              >
                <Text style={styles.trampo}>Trampo</Text>
              </Animated.View>
              <Animated.View
                style={[
                  styles.wordWrap,
                  {
                    opacity: feitoOpacity,
                    transform: [
                      { scale: feitoScale },
                      { translateY: feitoTranslateY },
                    ],
                  },
                ]}
              >
                <Text style={styles.feito}>Feito</Text>
              </Animated.View>
            </View>
            <Animated.View
              style={[
                styles.titleLine,
                { transform: [{ scaleX: lineScaleX }] },
              ]}
            />
          </View>

          <Animated.View style={{ opacity: dotsOpacity }}>
            <LoadingDots />
          </Animated.View>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ee4c58',
  },
  inkWrapper: {
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoContainer: {
    width: SCREEN_WIDTH * 0.38,
    height: SCREEN_WIDTH * 0.38,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: rp(20),
  },
  logo: {
    width: '100%',
    height: '100%',
  },
  textWrapper: {
    alignItems: 'center',
    marginTop: rp(8),
  },
  textRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  wordWrap: {
    flexDirection: 'row',
  },
  trampo: {
    fontSize: rf(34, 30, 40),
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 1.2,
    textShadowColor: 'rgba(0,0,0,0.25)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  feito: {
    fontSize: rf(34, 30, 40),
    fontWeight: '800',
    color: '#1a1a1a',
    letterSpacing: 1.2,
    textShadowColor: 'rgba(255,255,255,0.4)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  titleLine: {
    width: '100%',
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.9)',
    marginTop: rp(10),
    borderRadius: 2,
    maxWidth: SCREEN_WIDTH * 0.5,
  },
  loadingIndicator: {
    flexDirection: 'row',
    marginTop: rp(36),
    gap: rp(10),
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingDot: {
    width: rp(8),
    height: rp(8),
    borderRadius: rp(4),
    backgroundColor: '#fff',
  },
});
