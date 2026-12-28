import { Redirect, router } from 'expo-router';
import { View } from 'react-native';
import { useEffect, useState } from 'react';
import { Pop } from '@/components/motion';
import { Body, Button, Card, Rise, Screen, Stamp, Title } from '@/components/ui';
import { copy } from '@/config/copy';
import { theme } from '@/config/theme';
import { useSession } from '@/state/session';

export default function Welcome() {
  const { db, ready } = useSession();
  // The sample promise gets stamped a beat after the screen appears.
  const [stamped, setStamped] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setStamped(true), 900);
    return () => clearTimeout(id);
  }, []);
  if (!ready) return <View style={{ flex: 1, backgroundColor: theme.color.bg }} />;
  if (db) return <Redirect href="/board" />;
  return (
    <Screen
      footer={
        <>
          <Button label={copy.welcome.start} onPress={() => router.push('/create')} />
          <Button label={copy.welcome.join} kind="ghost" onPress={() => router.push('/join')} />
        </>
      }>
      <View style={{ height: 18 }} />
      <Pop big style={{ alignSelf: 'flex-start' }}>
        <Title size="hero">{copy.appName}</Title>
      </Pop>
      <Body dim>{copy.tagline}</Body>
      <Rise delay={250}>
        <Card style={{ paddingVertical: 24, paddingBottom: 58, borderWidth: 2, borderColor: stamped ? theme.color.accent : theme.color.line }}>
          <Title size="h2">{copy.welcome.sample}</Title>
          <Stamp label={copy.welcome.sampleStamp} show={stamped} />
        </Card>
      </Rise>
      {copy.welcome.how.map((line, i) => (
        <Rise key={line} delay={500 + i * 110}>
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <Title size="h2">{String(i + 1)}</Title>
            <Body style={{ flex: 1, fontWeight: '600' }}>{line}</Body>
          </Card>
        </Rise>
      ))}
    </Screen>
  );
}
