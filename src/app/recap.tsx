import { router } from 'expo-router';
import { Image, View } from 'react-native';
import { Confetti, Pop } from '@/components/motion';
import { Avatar, Body, Button, Card, Label, Lives, Rise, Screen, Title } from '@/components/ui';
import { copy } from '@/config/copy';
import { rules } from '@/config/rules';
import { ranked } from '@/data/game';
import { useSession } from '@/state/session';

export default function Recap() {
  const { db, run } = useSession();
  if (!db) return null;
  const order = ranked(db);
  const last = order[order.length - 1];
  const keptWeeks = db.history.filter((h) => h.rows.find((r) => r.memberId === db.meId)?.kept).length;
  const photos = db.checkins.filter((c) => c.memberId === db.meId && c.photoUri).sort((a, b) => a.week - b.week);

  return (
    <Screen
      overlay={<Confetti fire={order[0].id === db.meId} count={60} />}
      footer={
        <Button
          label={copy.recap.again}
          onPress={async () => {
            await run((s) => s.reset());
            router.replace('/');
          }}
        />
      }>
      <Label>{db.squad.name}</Label>
      <Title size="hero">{copy.recap.title}</Title>
      <Body>{copy.recap.kept(keptWeeks, rules.seasonWeeks)}</Body>
      {photos.length > 0 && (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {photos.map((p, i) => (
            <Rise key={p.id} delay={i * 250}>
              <Image source={{ uri: p.photoUri! }} style={{ width: 72, height: 72, borderRadius: 12 }} />
            </Rise>
          ))}
        </View>
      )}
      {order.map((m, i) => (
        <Rise key={m.id} delay={i * 90}>
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            {i === 0 ? (
              <Pop big delay={500} style={{ width: 26 }}><Body style={{ fontWeight: '900' }}>🏆</Body></Pop>
            ) : (
              <Body style={{ fontWeight: '900', width: 26 }}>{String(i + 1)}</Body>
            )}
            <Avatar emoji={m.emoji} out={m.status === 'out'} />
            <View style={{ flex: 1 }}>
              <Body style={{ fontWeight: '800' }}>{m.name}</Body>
              <Lives lives={m.lives} total={rules.startingLives} />
            </View>
            <Title size="h2">{String(m.points)}</Title>
          </Card>
        </Rise>
      ))}
      <Card alt>
        <Body style={{ fontWeight: '700' }}>{copy.recap.forfeit(last.name, db.squad.forfeit)}</Body>
      </Card>
    </Screen>
  );
}
