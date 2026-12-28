import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { feel } from '@/components/motion';
import { Body, Button, Card, Field, Label, Screen, Title } from '@/components/ui';
import { copy } from '@/config/copy';
import { rules } from '@/config/rules';
import { theme } from '@/config/theme';
import { useSession } from '@/state/session';

export default function Checkin() {
  const { goalId } = useLocalSearchParams<{ goalId: string }>();
  const { db, run } = useSession();
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const goal = db?.goals.find((g) => g.id === goalId);
  if (!db || !goal) return null;

  async function pick() {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6 });
    if (!res.canceled) setPhotoUri(res.assets[0].uri);
  }
  async function post() {
    setBusy(true);
    setError('');
    try {
      await run((s) => s.postCheckin({ goalId: goal!.id, photoUri, note: note.trim() }));
      feel.win();
      router.back();
    } catch {
      setError(copy.checkin.failed);
      setBusy(false);
    }
  }

  return (
    <Screen
      footer={
        <>
          <Button label={copy.checkin.post} onPress={post} busy={busy} disabled={!photoUri || note.trim().length < 2} />
          <Button label={copy.common.back} kind="quiet" onPress={() => router.back()} />
        </>
      }>
      <Label>{copy.board.week(db.squad.week, rules.seasonWeeks)}</Label>
      <Title>{copy.checkin.title}</Title>
      <Body dim small>{copy.goal.sentence(goal.what, goal.times, rules.seasonWeeks, goal.why)}</Body>
      <Pressable onPress={pick}>
        {photoUri ? (
          <Image source={{ uri: photoUri }} style={{ width: '100%', aspectRatio: 1, borderRadius: theme.radius.card }} />
        ) : (
          <Card style={{ aspectRatio: 1.4, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderStyle: 'dashed', borderColor: theme.color.line }}>
            <Title>📸</Title>
            <Body style={{ fontWeight: '700' }}>{copy.checkin.pick}</Body>
          </Card>
        )}
      </Pressable>
      {photoUri ? <Button label={copy.checkin.change} kind="quiet" onPress={pick} style={{ minHeight: 30 }} /> : null}
      {error ? <Body small style={{ color: theme.color.nope }}>{error}</Body> : null}
      <View>
        <Field value={note} onChangeText={setNote} placeholder={copy.checkin.notePh} maxLength={120} />
      </View>
    </Screen>
  );
}
