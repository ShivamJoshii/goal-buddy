import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Confetti, Drop, feel } from '@/components/motion';
import { Avatar, Body, Button, Card, Dots, Field, Label, Screen, Stamp, Title } from '@/components/ui';
import { copy } from '@/config/copy';
import { flags } from '@/config/flags';
import { rules } from '@/config/rules';
import { theme } from '@/config/theme';
import { useSession } from '@/state/session';

type Answers = { what: string; times: string; why: string; ifThen: string };

export default function GoalBuilder() {
  const { db, run } = useSession();
  const steps = copy.goal.steps.filter((x) => x.key !== 'ifThen' || flags.ifThenLine);
  const [at, setAt] = useState(0);
  const [a, setA] = useState<Answers>({ what: '', times: '', why: '', ifThen: '' });
  const [worstOk, setWorstOk] = useState(false);
  const [witnessId, setWitnessId] = useState<string | null>(null);
  const [published, setPublished] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!db) return null;
  const others = db.members.filter((m) => m.id !== db.meId);
  const reviewAt = steps.length + (flags.witness && others.length ? 1 : 0);
  const total = reviewAt + 1;
  const sentence = copy.goal.sentence(a.what, a.times || '1', rules.seasonWeeks, a.why);

  const step = steps[at];
  const value = step ? a[step.key] : '';
  const canNext = step
    ? step.key === 'times'
      ? /^[1-9]\d?$/.test(value.trim()) && worstOk
      : value.trim().length > 2
    : at < reviewAt
      ? !!witnessId
      : true;

  async function publish() {
    setBusy(true);
    try {
      await run((s) => s.publishGoal({ ...a, witnessId }));
      setPublished(true);
      // The buzz lands with the stamp.
      setTimeout(feel.thud, 380);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  if (at === reviewAt) {
    return (
      <Screen
        overlay={<Confetti fire={published} />}
        footer={
          published ? (
            <Button label={copy.common.done} onPress={() => router.replace('/board')} />
          ) : (
            <>
              <Button label={copy.goal.publish} onPress={publish} busy={busy} />
              <Button label={copy.common.back} kind="quiet" onPress={() => setAt(at - 1)} />
            </>
          )
        }>
        <Dots count={total} at={at} />
        <Label>{copy.goal.review}</Label>
        <Card style={{ paddingVertical: 26, paddingBottom: published ? 64 : 26, borderWidth: 2, borderColor: published ? theme.color.accent : theme.color.line }}>
          <Title size="h2">{sentence}</Title>
          {a.ifThen ? <Body dim small>{a.ifThen}</Body> : null}
          <Stamp label={copy.goal.locked} show={published} />
        </Card>
        {published ? (
          <>
            <Body dim>{copy.goal.published}</Body>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              {others.map((m, i) => (
                <Drop key={m.id} delay={500 + i * 140}>
                  <Avatar emoji={m.emoji} size={38} />
                </Drop>
              ))}
              <Body small dim>{copy.board.watching(others.length)}</Body>
            </View>
          </>
        ) : null}
        {error ? <Body small style={{ color: theme.color.nope }}>{error}</Body> : null}
      </Screen>
    );
  }

  return (
    <Screen
      footer={
        <>
          <Button label={copy.common.next} onPress={() => setAt(at + 1)} disabled={!canNext} />
          <Button label={copy.common.back} kind="quiet" onPress={() => (at === 0 ? router.back() : setAt(at - 1))} />
        </>
      }>
      <Dots count={total} at={at} />
      {step ? (
        <>
          <Title>{step.q}</Title>
          <Body dim small>{step.hint}</Body>
          <Field
            key={step.key}
            autoFocus
            value={value}
            onChangeText={(t) => setA({ ...a, [step.key]: t })}
            placeholder={step.ph}
            keyboardType={step.key === 'times' ? 'number-pad' : 'default'}
            maxLength={step.key === 'times' ? 2 : 90}
          />
          {step.key === 'times' ? (
            <Card alt>
              <Body small>{copy.goal.worstWeekQ}</Body>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Button label={copy.goal.worstYes} kind={worstOk ? 'primary' : 'ghost'} onPress={() => setWorstOk(true)} style={{ flex: 1, minHeight: 48 }} />
                <Button label={copy.goal.worstNo} kind="ghost" onPress={() => { setWorstOk(false); setA({ ...a, times: '' }); }} style={{ flex: 1, minHeight: 48 }} />
              </View>
            </Card>
          ) : null}
        </>
      ) : (
        <>
          <Title>{copy.goal.witnessQ}</Title>
          <Body dim small>{copy.goal.witnessHint}</Body>
          {others.map((m) => (
            <Pressable key={m.id} onPress={() => setWitnessId(m.id)}>
              <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14, borderWidth: 2, borderColor: witnessId === m.id ? theme.color.accent : 'transparent' }}>
                <Avatar emoji={m.emoji} />
                <Body style={{ fontWeight: '700' }}>{m.name}</Body>
              </Card>
            </Pressable>
          ))}
        </>
      )}
    </Screen>
  );
}
