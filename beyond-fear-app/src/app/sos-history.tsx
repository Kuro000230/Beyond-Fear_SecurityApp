import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { LoadError } from '@/components/LoadError';
import { Loading } from '@/components/Loading';
import { Screen } from '@/components/Screen';
import { useMySos, type Sos } from '@/features/sos';
import { clock, dayAndClock } from '@/lib/time';

export default function SosHistory() {
  const { data, error, isFetching, refetch } = useMySos();
  return (
    <Screen kind="page">
      {error ? (
        <LoadError
          title={data ? 'This list may be out of date' : "Your history didn't load"}
          error={error}
          onRetry={refetch}
          retrying={isFetching}
        />
      ) : null}
      {!data && !error ? <Loading /> : null}
      {data?.alerts.length === 0 ? <Card title="No SOS yet">Every SOS you send will be listed here.</Card> : null}
      {data?.alerts.map((sos) => (
        <Card key={sos.id} title={dayAndClock(sos.createdAt)}>
          <AppText variant="small" color={sos.active ? 'dangerText' : 'safe'}>
            {sos.active || !sos.resolvedAt ? 'Still on' : `Marked safe at ${clock(sos.resolvedAt)}`}
          </AppText>
          {sos.recipients.map((person) => (
            <AppText key={person.id} variant="small" color="textMuted">
              {person.name}: {outcome(person)}
            </AppText>
          ))}
        </Card>
      ))}
    </Screen>
  );
}

function outcome({ inApp, seenAt, smsOpenedAt }: Sos['recipients'][number]) {
  const app = seenAt ? `seen at ${clock(seenAt)}` : inApp ? 'alerted in the app, not seen' : 'not alerted in the app';
  return smsOpenedAt ? `${app}, SMS opened` : app;
}
