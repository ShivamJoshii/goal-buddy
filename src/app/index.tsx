import { Redirect, router } from 'expo-router';
import { View } from 'react-native';
import { Body, Button, Card, Rise, Screen, Title } from '@/components/ui';
import { copy } from '@/config/copy';
import { theme } from '@/config/theme';
import { useSession } from '@/state/session';

export default function Welcome() {
  const { db, ready } = useSession();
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
      <View style={{ height: 30 }} />
      <Title size="hero">{copy.appName}</Title>
      <Body dim>{copy.tagline}</Body>
      <View style={{ height: 10 }} />
      {copy.welcome.how.map((line, i) => (
        <Rise key={line} delay={i * 110}>
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <Title size="h2">{String(i + 1)}</Title>
            <Body style={{ flex: 1, fontWeight: '600' }}>{line}</Body>
          </Card>
        </Rise>
      ))}
    </Screen>
  );
}
