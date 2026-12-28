import { router } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';
import { BrokenHeart, Confetti, Pop, feel } from '@/components/motion';
import { Avatar, Body, Button, Card, Label, Pill, Rise, Screen, Title } from '@/components/ui';
import { copy } from '@/config/copy';
import { rules } from '@/config/rules';
import { theme } from '@/config/theme';
import { ranked } from '@/data/game';
import { useSession } from '@/state/session';

// The weekly card: one square per week per person, a roast and a toast.
export default function WeeklyCard() {
  const { db } = useSession();
  const last = db?.history[db.history.length - 1];
  const mine = last?.rows.find((r) => r.memberId === db?.meId);
  const iKept = !!mine?.kept;
  const week = last?.week;

  // The phone buzzes with the result as this week's squares land.
  useEffect(() => {
    if (!week) return;
    const id = setTimeout(() => (iKept ? feel.win() : feel.lose()), 700);
    return () => clearTimeout(id);
  }, [week, iKept]);

  if (!db || !last) return null;
  const done = db.squad.finished;
  const order = ranked(db);

  return (
    <Screen
      overlay={<Confetti fire={iKept} />}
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
          {order.map((m, i) => {
            const now = last.rows.find((r) => r.memberId === m.id);
            return (
              <View key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Avatar emoji={m.emoji} size={34} out={m.status === 'out'} />
                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Body style={{ fontWeight: '700' }}>{m.name}</Body>
                  {now?.lifeLost ? <BrokenHeart delay={700 + i * 120} /> : null}
                  {now?.cameBack ? <Pop delay={700 + i * 120} big><Pill label={copy.card.back} tone="gold" /></Pop> : null}
                </View>
                <View style={{ flexDirection: 'row', gap: 5 }}>
                  {Array.from({ length: rules.seasonWeeks }).map((_, w) => {
                    const row = db.history[w]?.rows.find((r) => r.memberId === m.id);
                    const col = !row ? theme.color.line : row.kept ? theme.color.accent : theme.color.nope;
                    const latest = w === db.history.length - 1;
                    // Past weeks are already there; this week's square lands last, with a bounce.
                    return (
                      <Pop key={w} delay={latest ? 450 + i * 120 : 0} big={latest} style={{ width: 22, height: 22, borderRadius: 6, backgroundColor: col }} />
                    );
                  })}
                </View>
              </View>
            );
          })}
        </Card>
      </Rise>
      {last.roast ? (
        <Rise delay={900}>
          <Card>
            <Label>🔥 {copy.card.roast}</Label>
            <Body style={{ fontWeight: '600' }}>{last.roast}</Body>
          </Card>
        </Rise>
      ) : null}
      {last.toast ? (
        <Rise delay={1100}>
          <Card>
            <Label>🥂 {copy.card.toast}</Label>
            <Body style={{ fontWeight: '600' }}>{last.toast}</Body>
          </Card>
        </Rise>
      ) : null}
    </Screen>
  );
}
