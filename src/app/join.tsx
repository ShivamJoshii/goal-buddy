import { router } from 'expo-router';
import { useState } from 'react';
import { Body, Button, Field, Screen, Title } from '@/components/ui';
import { copy } from '@/config/copy';
import { theme } from '@/config/theme';
import { useSession } from '@/state/session';
import { EMOJIS, EmojiPicker } from './create';

export default function Join() {
  const { run } = useSession();
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState(EMOJIS[3]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function go() {
    setBusy(true);
    setError('');
    try {
      await run((s) => s.joinSquad({ code: code.trim().toUpperCase(), name: name.trim(), emoji }));
      router.replace('/goal');
    } catch (e: any) {
      setError(e.message);
      setBusy(false);
    }
  }

  return (
    <Screen
      footer={
        <>
          <Button label="Join the squad" onPress={go} busy={busy} disabled={code.trim().length < 4 || !name.trim()} />
          <Button label={copy.common.back} kind="quiet" onPress={() => router.back()} />
        </>
      }>
      <Title>{copy.join.codeQ}</Title>
      <Field autoFocus autoCapitalize="characters" value={code} onChangeText={setCode} placeholder="ABC123" maxLength={8} />
      <Field value={name} onChangeText={setName} placeholder={copy.create.youPh} maxLength={16} />
      <EmojiPicker value={emoji} onChange={setEmoji} />
      {error ? <Body small style={{ color: theme.color.nope }}>{error}</Body> : null}
    </Screen>
  );
}
