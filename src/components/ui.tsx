import React, { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '@/config/theme';
import { Shake, feel, native } from './motion';

const c = theme.color;

// `overlay` sits on top of everything and ignores touches (confetti goes there).
export function Screen({ children, footer, overlay }: { children: React.ReactNode; footer?: React.ReactNode; overlay?: React.ReactNode }) {
  return (
    <SafeAreaView style={s.safe}>
      <View style={s.frame}>
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
        {footer ? <View style={s.footer}>{footer}</View> : null}
        {overlay}
      </View>
    </SafeAreaView>
  );
}

export function Title({ children, size = 'title' }: { children: React.ReactNode; size?: 'hero' | 'title' | 'h2' }) {
  return <Text style={[s.title, { fontSize: theme.type[size], lineHeight: theme.type[size] * 1.12 }]}>{children}</Text>;
}
export function Body({ children, dim, small, style }: { children: React.ReactNode; dim?: boolean; small?: boolean; style?: any }) {
  return (
    <Text style={[s.body, dim && { color: c.dim }, small && { fontSize: theme.type.small, lineHeight: 20 }, style]}>
      {children}
    </Text>
  );
}
export function Label({ children }: { children: React.ReactNode }) {
  return <Text style={s.label}>{children}</Text>;
}

export function Button({
  label,
  onPress,
  kind = 'primary',
  disabled,
  busy,
  style,
}: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'ghost' | 'nope' | 'quiet';
  disabled?: boolean;
  // Shows a spinner and ignores taps while something is being sent.
  busy?: boolean;
  style?: ViewStyle;
}) {
  const bg = kind === 'primary' ? c.accent : kind === 'nope' ? c.nope : kind === 'ghost' ? c.cardAlt : 'transparent';
  const fg = kind === 'primary' ? c.onAccent : kind === 'quiet' ? c.dim : c.text;
  const press = useRef(new Animated.Value(0)).current;
  const to = (v: number) => Animated.spring(press, { toValue: v, useNativeDriver: native, speed: 40, bounciness: 10 }).start();
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || busy}
      onPressIn={() => to(1)}
      onPressOut={() => to(0)}
      onPress={() => {
        feel.tap();
        onPress();
      }}
      style={style}>
      <Animated.View
        style={[
          s.button,
          { backgroundColor: bg, opacity: disabled ? 0.35 : 1, transform: [{ scale: press.interpolate({ inputRange: [0, 1], outputRange: [1, 0.95] }) }] },
          style?.minHeight ? { minHeight: style.minHeight } : null,
        ]}>
        {busy ? <ActivityIndicator color={fg} /> : <Text style={[s.buttonText, { color: fg }]}>{label}</Text>}
      </Animated.View>
    </Pressable>
  );
}

export function Card({ children, style, alt }: { children: React.ReactNode; style?: ViewStyle; alt?: boolean }) {
  return <View style={[s.card, alt && { backgroundColor: c.cardAlt }, style]}>{children}</View>;
}

export function Field(props: TextInputProps) {
  return <TextInput placeholderTextColor={c.dim} {...props} style={[s.field, props.style]} />;
}

export function Avatar({ emoji, size = 44, out }: { emoji: string; size?: number; out?: boolean }) {
  return (
    <View style={[s.avatar, { width: size, height: size, borderRadius: size / 2, opacity: out ? 0.4 : 1 }]}>
      <Text style={{ fontSize: size * 0.55 }}>{emoji}</Text>
    </View>
  );
}

// Hearts shake when one is lost.
export function Lives({ lives, total }: { lives: number; total: number }) {
  const prev = useRef(lives);
  const [lost, setLost] = React.useState(0);
  useEffect(() => {
    if (lives < prev.current) setLost((n) => n + 1);
    prev.current = lives;
  }, [lives]);
  return (
    <Shake trigger={lost}>
      <View style={{ flexDirection: 'row', gap: 2 }}>
        {Array.from({ length: total }).map((_, i) => (
          <Text key={i} style={{ fontSize: 15, opacity: i < lives ? 1 : 0.2 }}>
            {i < lives ? '❤️' : '🖤'}
          </Text>
        ))}
      </View>
    </Shake>
  );
}

export function Pill({ label, tone = 'dim' }: { label: string; tone?: 'dim' | 'accent' | 'nope' | 'gold' }) {
  const col = tone === 'accent' ? c.accent : tone === 'nope' ? c.nope : tone === 'gold' ? c.gold : c.dim;
  return (
    <View style={[s.pill, { borderColor: col }]}>
      <Text style={{ color: col, fontSize: theme.type.tiny, fontWeight: '800', letterSpacing: 0.6 }}>{label}</Text>
    </View>
  );
}

export function Dots({ count, at }: { count: number; at: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 6, marginBottom: 20 }}>
      {Array.from({ length: count }).map((_, i) => (
        <View key={i} style={{ height: 5, flex: 1, borderRadius: 3, backgroundColor: i <= at ? c.accent : c.line }} />
      ))}
    </View>
  );
}

// Season progress: one bar per week, filled up to the current one.
export function Weeks({ total, at }: { total: number; at: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {Array.from({ length: total }).map((_, i) => (
        <View key={i} style={{ height: 6, flex: 1, borderRadius: 3, backgroundColor: i < at - 1 ? c.accent : i === at - 1 ? c.text : c.line }} />
      ))}
    </View>
  );
}

// One number with a small label under it.
export function Stat({ value, label }: { value: React.ReactNode; label: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 4 }}>
      {typeof value === 'string' ? <Text style={[s.title, { fontSize: 26 }]}>{value}</Text> : <View style={{ height: 32, justifyContent: 'center' }}>{value}</View>}
      <Text style={s.label}>{label}</Text>
    </View>
  );
}

// The "locked in" stamp that lands when a promise is published.
export function Stamp({ label, show }: { label: string; show: boolean }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!show) return;
    Animated.timing(v, {
      toValue: 1,
      duration: theme.motion.stamp,
      easing: Easing.out(Easing.back(2.2)),
      useNativeDriver: native,
    }).start();
  }, [show, v]);
  if (!show) return null;
  return (
    <Animated.View
      style={[
        s.stamp,
        {
          opacity: v,
          transform: [{ rotate: '-8deg' }, { scale: v.interpolate({ inputRange: [0, 1], outputRange: [2.4, 1] }) }],
        },
      ]}>
      <Text style={s.stampText}>{label}</Text>
    </Animated.View>
  );
}

// Fades and lifts its children in; used for cards arriving on screen.
export function Rise({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 380, delay, easing: Easing.out(Easing.cubic), useNativeDriver: native }).start();
  }, [v, delay]);
  return (
    <Animated.View style={{ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }}>
      {children}
    </Animated.View>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.bg },
  frame: { flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center' },
  scroll: { padding: 22, paddingBottom: 40, gap: theme.gap },
  footer: { padding: 22, paddingTop: 10, gap: 10 },
  title: { color: c.text, fontWeight: '900', letterSpacing: -0.6 },
  body: { color: c.text, fontSize: theme.type.body, lineHeight: 24 },
  label: { color: c.dim, fontSize: theme.type.tiny, fontWeight: '800', letterSpacing: 1.2, textTransform: 'uppercase' },
  button: { minHeight: 58, borderRadius: theme.radius.button, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  buttonText: { fontSize: 18, fontWeight: '800' },
  card: { backgroundColor: c.card, borderRadius: theme.radius.card, padding: 18, gap: 10 },
  field: {
    backgroundColor: c.card,
    color: c.text,
    borderRadius: theme.radius.button,
    paddingHorizontal: 18,
    paddingVertical: 16,
    fontSize: 20,
    fontWeight: '600',
    borderWidth: 1,
    borderColor: c.line,
  },
  avatar: { backgroundColor: c.cardAlt, alignItems: 'center', justifyContent: 'center' },
  pill: { borderWidth: 1.5, borderRadius: 8, paddingHorizontal: 7, paddingVertical: 3, alignSelf: 'flex-start' },
  stamp: {
    position: 'absolute',
    right: 14,
    bottom: 14,
    borderWidth: 3,
    borderColor: c.accent,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  stampText: { color: c.accent, fontWeight: '900', fontSize: 18, letterSpacing: 2 },
});
