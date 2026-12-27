import { router } from 'expo-router';
import { Image, View } from 'react-native';
import { Avatar, Body, Button, Card, Rise, Screen, Title } from '@/components/ui';
import { copy } from '@/config/copy';
import { theme } from '@/config/theme';
import { useSession } from '@/state/session';

export default function Vote() {
  const { db, run } = useSession();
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

  return (
    <Screen footer={<Button label={copy.common.back} kind="quiet" onPress={() => router.back()} />}>
      <Title>{copy.vote.title}</Title>
      {!c || !author || !goal ? (
        <Body dim>{copy.vote.empty}</Body>
      ) : (
        <Rise key={c.id}>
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
            {c.photoUri ? (
              <Image source={{ uri: c.photoUri }} style={{ width: '100%', aspectRatio: 1, borderRadius: 16 }} />
            ) : (
              <View style={{ aspectRatio: 1.5, borderRadius: 16, backgroundColor: theme.color.cardAlt, alignItems: 'center', justifyContent: 'center' }}>
                <Title size="hero">{author.emoji}</Title>
              </View>
            )}
            <Body>{c.note}</Body>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button label={copy.vote.nope} kind="nope" onPress={() => run((s) => s.vote(c.id, 'nope'))} style={{ flex: 1 }} />
              <Button label={copy.vote.legit} onPress={() => run((s) => s.vote(c.id, 'legit'))} style={{ flex: 1 }} />
            </View>
          </Card>
        </Rise>
      )}
    </Screen>
  );
}
