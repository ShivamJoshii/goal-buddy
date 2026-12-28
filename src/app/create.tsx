import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Share, Text, View } from 'react-native';
import { Body, Button, Card, Dots, Field, Label, Screen, Title } from '@/components/ui';
import { copy } from '@/config/copy';
import { theme } from '@/config/theme';
import { useSession } from '@/state/session';

export const EMOJIS = ['🦁', '🐯', '🐸', '🐙', '🦄', '🐝', '🐧', '🦖', '🐼', '🦩', '🐢', '🦈'];

export default function Create() {
  const { run, db } = useSession();
  const [step, setStep] = useState(0);
  const [squadName, setSquadName] = useState('');
  const [forfeit, setForfeit] = useState('');
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState(EMOJIS[0]);
  const [busy, setBusy] = useState(false);

  const ok = [squadName.trim().length > 1, forfeit.trim().length > 3, name.trim().length > 0][step] ?? true;

  async function next() {
    if (step < 2) return setStep(step + 1);
    setBusy(true);
    await run((s) => s.createSquad({ squadName: squadName.trim(), forfeit: forfeit.trim(), name: name.trim(), emoji }));
    setBusy(false);
    setStep(3);
  }

  if (step === 3 && db) {
    const msg = copy.create.shareMsg(db.squad.name, db.squad.inviteCode, db.squad.forfeit);
    return (
      <Screen footer={<Button label={copy.create.next} onPress={() => router.replace('/goal')} />}>
        <View style={{ height: 20 }} />
        <Title>{copy.create.done}</Title>
        <Body dim>{copy.create.share}</Body>
        <Card style={{ alignItems: 'center', paddingVertical: 28 }}>
          <Label>{db.squad.name}</Label>
          <Text style={{ color: theme.color.accent, fontSize: 44, fontWeight: '900', letterSpacing: 6 }}>
            {db.squad.inviteCode}
          </Text>
        </Card>
        <Card alt>
          <Body small dim>
            {msg}
          </Body>
        </Card>
        <Button label="Share the invite" kind="ghost" onPress={() => Share.share({ message: msg }).catch(() => {})} />
      </Screen>
    );
  }

  return (
    <Screen
      footer={
        <>
          <Button label={copy.common.next} onPress={next} busy={busy} disabled={!ok} />
          <Button label={copy.common.back} kind="quiet" onPress={() => (step === 0 ? router.back() : setStep(step - 1))} />
        </>
      }>
      <Dots count={3} at={step} />
      {step === 0 && (
        <>
          <Title>{copy.create.nameQ}</Title>
          <Field autoFocus value={squadName} onChangeText={setSquadName} placeholder={copy.create.namePh} maxLength={28} />
        </>
      )}
      {step === 1 && (
        <>
          <Title>{copy.create.forfeitQ}</Title>
          <Field autoFocus value={forfeit} onChangeText={setForfeit} placeholder={copy.create.forfeitPh} maxLength={80} />
          <View style={{ gap: 8 }}>
            {copy.create.forfeitIdeas.map((idea) => (
              <Pressable key={idea} onPress={() => setForfeit(idea)}>
                <Card alt style={{ paddingVertical: 12 }}>
                  <Body small>{idea}</Body>
                </Card>
              </Pressable>
            ))}
          </View>
        </>
      )}
      {step === 2 && (
        <>
          <Title>{copy.create.youQ}</Title>
          <Field autoFocus value={name} onChangeText={setName} placeholder={copy.create.youPh} maxLength={16} />
          <EmojiPicker value={emoji} onChange={setEmoji} />
        </>
      )}
    </Screen>
  );
}

export function EmojiPicker({ value, onChange }: { value: string; onChange: (e: string) => void }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
      {EMOJIS.map((e) => (
        <Pressable
          key={e}
          onPress={() => onChange(e)}
          style={{
            width: 58,
            height: 58,
            borderRadius: 29,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: theme.color.card,
            borderWidth: 2.5,
            borderColor: value === e ? theme.color.accent : 'transparent',
          }}>
          <Text style={{ fontSize: 30 }}>{e}</Text>
        </Pressable>
      ))}
    </View>
  );
}
