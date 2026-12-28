import * as Haptics from 'expo-haptics';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Dimensions, Easing, Platform, StyleSheet, Text, View } from 'react-native';
import { theme } from '@/config/theme';

// Everything that moves or buzzes lives here, so the feel of the app can be
// tuned in one place. Timings come from theme.motion.

export const native = Platform.OS !== 'web';

// Phone vibrations. Silent in a browser.
export const feel = {
  tap() {
    if (native) Haptics.selectionAsync().catch(() => {});
  },
  thud() {
    if (native) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
  },
  win() {
    if (native) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  },
  lose() {
    if (native) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
  },
};

// Pops in with a small overshoot.
export function Pop({ children, delay = 0, big, style }: { children?: React.ReactNode; delay?: number; big?: boolean; style?: any }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, {
      toValue: 1,
      duration: big ? 520 : theme.motion.drop,
      delay,
      easing: Easing.out(Easing.back(big ? 3.2 : 1.8)),
      useNativeDriver: native,
    }).start();
  }, [v, delay, big]);
  return <Animated.View style={[style, { opacity: v.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }), transform: [{ scale: v }] }]}>{children}</Animated.View>;
}

// Falls in from above and bounces once. Used for squad mates arriving.
export function Drop({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 620, delay, easing: Easing.bounce, useNativeDriver: native }).start();
  }, [v, delay]);
  return (
    <Animated.View style={{ opacity: v.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 1, 1] }), transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-46, 0] }) }] }}>
      {children}
    </Animated.View>
  );
}

// Breathes gently to draw the eye. Used for things waiting on the player.
export function Pulse({ children }: { children: React.ReactNode }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: native }),
        Animated.timing(v, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: native }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v]);
  return <Animated.View style={{ transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.025] }) }] }}>{children}</Animated.View>;
}

// Shakes side to side whenever `trigger` changes to a new truthy value.
export function Shake({ children, trigger, delay = 0 }: { children: React.ReactNode; trigger: unknown; delay?: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!trigger) return;
    v.setValue(0);
    Animated.timing(v, { toValue: 1, duration: theme.motion.heart, delay, easing: Easing.linear, useNativeDriver: native }).start();
  }, [trigger, v, delay]);
  const x = v.interpolate({ inputRange: [0, 0.15, 0.3, 0.45, 0.6, 0.75, 1], outputRange: [0, -7, 7, -6, 5, -3, 0] });
  return <Animated.View style={{ transform: [{ translateX: x }] }}>{children}</Animated.View>;
}

// A number that counts up (or down) to its new value.
export function useCount(value: number, ms = 700) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = from.current;
    if (start === value) return;
    const t0 = Date.now();
    const id = setInterval(() => {
      const p = Math.min(1, (Date.now() - t0) / ms);
      const eased = 1 - Math.pow(1 - p, 3);
      setShown(Math.round(start + (value - start) * eased));
      if (p >= 1) {
        clearInterval(id);
        from.current = value;
      }
    }, 30);
    return () => clearInterval(id);
  }, [value, ms]);
  return shown;
}

const COLORS = [theme.color.accent, theme.color.gold, theme.color.text, theme.color.nope];

// A burst of confetti over the whole screen. Render it in a Screen's overlay.
export function Confetti({ fire, count = 34 }: { fire: boolean; count?: number }) {
  const { width, height } = Dimensions.get('window');
  const w = Math.min(width, 520);
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: Math.random() * w,
        drift: (Math.random() - 0.5) * 140,
        size: 7 + Math.random() * 7,
        color: COLORS[i % COLORS.length],
        ms: 1500 + Math.random() * 1300,
        delay: Math.random() * 260,
        spin: (Math.random() > 0.5 ? 1 : -1) * (360 + Math.random() * 540),
        v: new Animated.Value(0),
      })),
    [count, w],
  );
  useEffect(() => {
    if (!fire) return;
    pieces.forEach((p) => {
      p.v.setValue(0);
      Animated.timing(p.v, { toValue: 1, duration: p.ms, delay: p.delay, easing: Easing.in(Easing.quad), useNativeDriver: native }).start();
    });
  }, [fire, pieces]);
  if (!fire) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {pieces.map((p, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute',
            left: p.x,
            top: -20,
            width: p.size,
            height: p.size * 1.6,
            borderRadius: 2,
            backgroundColor: p.color,
            opacity: p.v.interpolate({ inputRange: [0, 0.85, 1], outputRange: [1, 1, 0] }),
            transform: [
              { translateY: p.v.interpolate({ inputRange: [0, 1], outputRange: [0, height + 40] }) },
              { translateX: p.v.interpolate({ inputRange: [0, 1], outputRange: [0, p.drift] }) },
              { rotate: p.v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${p.spin}deg`] }) },
            ],
          }}
        />
      ))}
    </View>
  );
}

// A heart that cracks: used when a life is lost.
export function BrokenHeart({ delay = 0 }: { delay?: number }) {
  return (
    <Shake trigger delay={delay}>
      <Pop delay={delay} big>
        <Text style={{ fontSize: 18 }}>💔</Text>
      </Pop>
    </Shake>
  );
}
