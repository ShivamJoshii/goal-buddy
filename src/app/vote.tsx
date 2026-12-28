import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Animated, Easing, Image, Text, View } from 'react-native';
import { feel, native } from '@/components/motion';
import { Avatar, Body, Button, Card, Rise, Screen, Title } from '@/components/ui';
import { copy } from '@/config/copy';
import { theme } from '@/config/theme';
import { useSession } from '@/state/session';

export default function Vote() {
  const { db, run } = useSession();
  const fly = useRef(new Animated.Value(0)).current;
  const [verdict, setVerdict] = useState<'legit' | 'nope' | null>(null);
  if (!db) return null;
  const pending = db.checkins.filter(
    (c) =>
      c.week === db.squad.week &&
      c.memberId !== db.meId &&
      c.result === 'pending' &&
      !db.votes.some((v) => v.checkinId === c.id && v.memberId === db.meId),
  );
  const c = pending[0];
  const author = c && db.members.find((m) => m.id === c.memberId);
  const goal = c && db.goals.find((g) => g.id === c.goalId);

  // The verdict stamps onto the card, then the card flies off to that side.
  function decide(value: 'legit' | 'nope') {
    if (verdict || !c) return;
    setVerdict(value);
    if (value === 'legit') feel.win();
    else feel.thud();
    Animated.timing(fly, { toValue: value === 'legit' ? 1 : -1, duration: theme.motion.flip, delay: 220, easing: Easing.in(Easing.cubic), useNativeDriver: native }).start(async () => {
      try {
        await run((s) => s.vote(c.id, value));
      } finally {
        fly.setValue(0);
        setVerdict(null);
      }
    });
  }

  const tone = verdict === 'nope' ? theme.color.nope : theme.color.accent;
  return (
    <Screen footer={<Button label={copy.common.back} kind="quiet" onPress={() => router.back()} />}>
      <Title>{copy.vote.title}</Title>
      {!c || !author || !goal ? (
        <Body dim>{copy.vote.empty}</Body>
      ) : (
        <Rise key={c.id}>
          <Animated.View
            style={{
              transform: [
                { translateX: fly.interpolate({ inputRange: [-1, 1], outputRange: [-520, 520] }) },
                { rotate: fly.interpolate({ inputRange: [-1, 1], outputRange: ['-14deg', '14deg'] }) },
              ],
              opacity: fly.interpolate({ inputRange: [-1, 0, 1], outputRange: [0, 1, 0] }),
            }}>
            <Card style={{ gap: 14 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Avatar emoji={author.emoji} />
                <View style={{ flex: 1 }}>
                  <Body style={{ fontWeight: '800' }}>{author.name}</Body>
                  <Body small dim>
                    {goal.what}, {goal.times}× a week
                  </Body>
                </View>
                <Body small dim>{pending.length} left</Body>
              </View>
              <View>
                {c.photoUri ? (
                  <Image source={{ uri: c.photoUri }} style={{ width: '100%', aspectRatio: 1, borderRadius: 16 }} />
                ) : (
                  <View style={{ aspectRatio: 1.5, borderRadius: 16, backgroundColor: theme.color.cardAlt, alignItems: 'center', justifyContent: 'center' }}>
                    <Title size="hero">{author.emoji}</Title>
                  </View>
                )}
                {verdict ? <Verdict label={verdict === 'legit' ? copy.vote.legit : copy.vote.nope} color={tone} /> : null}
              </View>
              <Body>{c.note}</Body>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Button label={copy.vote.nope} kind="nope" onPress={() => decide('nope')} style={{ flex: 1 }} />
                <Button label={copy.vote.legit} onPress={() => decide('legit')} style={{ flex: 1 }} />
              </View>
            </Card>
          </Animated.View>
        </Rise>
      )}
    </Screen>
  );
}

function Verdict({ label, color }: { label: string; color: string }) {
  const v = useRef(new Animated.Value(0)).current;
  const started = useRef(false);
  if (!started.current) {
    started.current = true;
    Animated.timing(v, { toValue: 1, duration: 220, easing: Easing.out(Easing.back(2.4)), useNativeDriver: native }).start();
  }
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: 0,
        right: 0,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: v,
        transform: [{ rotate: '-10deg' }, { scale: v.interpolate({ inputRange: [0, 1], outputRange: [2.2, 1] }) }],
      }}>
      <View style={{ borderWidth: 5, borderColor: color, borderRadius: 14, paddingHorizontal: 18, paddingVertical: 6, backgroundColor: 'rgba(13,13,17,0.72)' }}>
        <Text style={{ color, fontSize: 40, fontWeight: '900', letterSpacing: 3 }}>{label.toUpperCase()}</Text>
      </View>
    </Animated.View>
  );
}
