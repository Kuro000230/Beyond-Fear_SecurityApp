import { Card } from '@/components/Card';
import { Screen } from '@/components/Screen';
import { ServerStatus } from '@/components/ServerStatus';

export default function Home() {
  return (
    <Screen title="Beyond Fear">
      <ServerStatus />
      <Card title="Coming soon">SOS and fake call will be on this screen.</Card>
    </Screen>
  );
}
