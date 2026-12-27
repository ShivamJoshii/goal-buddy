import { router } from 'expo-router';
import { View } from 'react-native';
import { Avatar, Body, Button, Card, Label, Rise, Screen, Title } from '@/components/ui';
import { copy } from '@/config/copy';
import { rules } from '@/config/rules';
import { theme } from '@/config/theme';
import { ranked } from '@/data/game';
import { useSession } from '@/state/session';

// The weekly card: one square per week per person, a roast and a toast.
export default function WeeklyCard() {
  const { db } = useSession();
  if (!db) return null;
  const last = db.history[db.history.length - 1];
  if (!last) return null;
  const done = db.squad.finished;

  return (
    <Screen
      footer={
        <Button
          label={done ? copy.card.seasonDone : copy.card.next}
          onPress={() => router.replace(done ? '/recap' : '/board')}
        />
      }>
      <Title>{copy.card.title(last.week)}</Title>
      <Rise>
        <Card style={{ borderWidth: 2, borderColor: theme.color.accent, gap: 14 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Label>{db.squad.name}</Label>
            <Label>{copy.appName}</Label>
          </View>
          {ranked(db).map((m) => (
            <View key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Avatar emoji={m.emoji} size={34} out={m.status === 'out'} />
              <Body style={{ flex: 1, fontWeight: '700' }}>{m.name}</Body>
              <View style={{ flexDirection: 'row', gap: 5 }}>
                {Array.from({ length: rules.seasonWeeks }).map((_, w) => {
                  const row = db.history[w]?.rows.find((r) => r.memberId === m.id);
                  const col = !row ? theme.color.line : row.kept ? theme.color.accent : theme.color.nope;
                  return <View key={w} style={{ width: 22, height: 22, borderRadius: 6, backgroundColor: col }} />;
                })}
              </View>
            </View>
          ))}
        </Card>
      </Rise>
      {last.roast ? (
        <Rise delay={200}>
          <Card>
            <Label>🔥 {copy.card.roast}</Label>
            <Body style={{ fontWeight: '600' }}>{last.roast}</Body>
          </Card>
        </Rise>
      ) : null}
      {last.toast ? (
        <Rise delay={350}>
          <Card>
            <Label>🥂 {copy.card.toast}</Label>
            <Body style={{ fontWeight: '600' }}>{last.toast}</Body>
          </Card>
        </Rise>
      ) : null}
    </Screen>
  );
}
