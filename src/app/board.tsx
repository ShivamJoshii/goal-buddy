import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Pop, Pulse, useCount } from '@/components/motion';
import { Avatar, Body, Button, Card, Label, Lives, Pill, Rise, Screen, Stat, Title, Weeks } from '@/components/ui';
import { copy } from '@/config/copy';
import { flags } from '@/config/flags';
import { rules } from '@/config/rules';
import { theme } from '@/config/theme';
import { ranked } from '@/data/game';
import { useSession } from '@/state/session';

export default function Board() {
  const { db, ready, run } = useSession();
  const [ending, setEnding] = useState(false);
  if (!ready) return null;
  if (!db) return <Redirect href="/" />;
  if (db.squad.finished) return <Redirect href="/card" />;

  const week = db.squad.week;
  const myGoals = db.goals.filter((g) => g.memberId === db.meId);
  const toVote = db.checkins.filter(
    (c) =>
      c.week === week &&
      c.memberId !== db.meId &&
      c.result === 'pending' &&
      !db.votes.some((v) => v.checkinId === c.id && v.memberId === db.meId),
  );
  const order = ranked(db);
  const me = db.members.find((m) => m.id === db.meId);
  const myRank = order.findIndex((m) => m.id === db.meId) + 1;

  async function endWeek() {
    setEnding(true);
    try {
      const after = await run((s) => s.closeWeek());
      // When the season ends, the redirect above shows the final card.
      if (!after.squad.finished) router.push('/card');
    } finally {
      setEnding(false);
    }
  }

  return (
    <Screen>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Label>{copy.board.week(week, rules.seasonWeeks)}</Label>
        <Pill label={db.squad.inviteCode} />
      </View>
      <Weeks total={rules.seasonWeeks} at={week} />
      <Title>{db.squad.name}</Title>
      {me ? (
        <Card style={{ flexDirection: 'row', paddingVertical: 20 }}>
          <Stat value={`#${myRank}`} label={copy.board.rank} />
          <View style={{ width: 1, backgroundColor: theme.color.line }} />
          <Stat value={me.status === 'out' ? <Pill label={copy.board.out} tone="nope" /> : <Lives lives={me.lives} total={rules.startingLives} />} label={copy.board.lives} />
          <View style={{ width: 1, backgroundColor: theme.color.line }} />
          <Stat value={<Points value={me.points} />} label={copy.board.points} />
        </Card>
      ) : null}
      <Card alt style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Title size="h2">🎯</Title>
        <View style={{ flex: 1, gap: 2 }}>
          <Label>{copy.board.forfeit}</Label>
          <Body style={{ fontWeight: '700' }}>{db.squad.forfeit}</Body>
        </View>
      </Card>

      {toVote.length > 0 && (
        <Pulse>
          <Pressable onPress={() => router.push('/vote')}>
            <Card style={{ backgroundColor: theme.color.accent, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Body style={{ color: theme.color.onAccent, fontWeight: '800' }}>{copy.board.votesWaiting(toVote.length)}</Body>
              <Body style={{ color: theme.color.onAccent, fontWeight: '900' }}>→</Body>
            </Card>
          </Pressable>
        </Pulse>
      )}

      <Label>{copy.board.myGoals}</Label>
      {myGoals.length === 0 && <Body dim>{copy.board.empty}</Body>}
      {myGoals.map((g) => {
        const c = db.checkins.find((x) => x.goalId === g.id && x.week === week);
        return (
          <Card key={g.id}>
            <Body style={{ fontWeight: '700' }}>
              {copy.goal.sentence(g.what, g.times, rules.seasonWeeks, g.why)}
            </Body>
            <Body small dim>{copy.board.watching(g.watchers.length)}</Body>
            {!c ? (
              <Button label={copy.board.checkIn} onPress={() => router.push({ pathname: '/checkin', params: { goalId: g.id } })} style={{ minHeight: 50 }} />
            ) : (
              <Pop key={c.result} big style={{ alignSelf: 'flex-start' }}>
                <Pill
                  label={(c.result === 'legit' ? copy.board.accepted : c.result === 'nope' ? copy.board.rejected : copy.board.posted).toUpperCase()}
                  tone={c.result === 'legit' ? 'accent' : c.result === 'nope' ? 'nope' : 'gold'}
                />
              </Pop>
            )}
          </Card>
        );
      })}
      {myGoals.length < rules.maxGoals && (
        <Button label={copy.board.addGoal} kind="ghost" onPress={() => router.push('/goal')} />
      )}

      <Label>{copy.board.squad}</Label>
      {order.map((m, i) => {
        const goal = db.goals.find((g) => g.memberId === m.id);
        const watching = goal?.watchers.includes(db.meId);
        return (
          <Rise key={m.id} delay={i * 60}>
            <Card style={{ gap: 8, borderWidth: 2, borderColor: m.id === db.meId ? theme.color.accent : 'transparent' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Body style={{ width: 24, fontWeight: '900', color: theme.color.dim }}>{i === 0 && m.points > 0 ? '👑' : i + 1}</Body>
                <Avatar emoji={m.emoji} out={m.status === 'out'} />
                <View style={{ flex: 1 }}>
                  <Body style={{ fontWeight: '800' }}>
                    {m.name}
                    {m.id === db.meId ? ' (you)' : ''}
                  </Body>
                  {m.status === 'out' ? <Pill label={copy.board.out} tone="nope" /> : <Lives lives={m.lives} total={rules.startingLives} />}
                </View>
                <Points value={m.points} />
              </View>
              {goal && m.id !== db.meId ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Body small dim style={{ flex: 1 }}>
                    {goal.what}, {goal.times}× a week
                  </Body>
                  {watching ? (
                    <Pill label="WATCHING" tone="accent" />
                  ) : (
                    <Pressable onPress={() => run((s) => s.watchGoal(goal.id))}>
                      <Pill label={copy.board.watch.toUpperCase()} />
                    </Pressable>
                  )}
                </View>
              ) : null}
            </Card>
          </Rise>
        );
      })}

      {flags.endWeekButton && (
        <>
          <View style={{ height: 6 }} />
          <Button label={copy.board.endWeek} kind="ghost" onPress={endWeek} busy={ending} />
          <Button label="Reset preview" kind="quiet" onPress={async () => { await run((s) => s.reset()); router.replace('/'); }} />
        </>
      )}
    </Screen>
  );
}

// Points tick up to their new value instead of jumping.
function Points({ value }: { value: number }) {
  return <Title size="h2">{String(useCount(value))}</Title>;
}
