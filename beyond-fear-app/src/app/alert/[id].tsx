import { useLocalSearchParams } from 'expo-router';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { FormError } from '@/components/FormError';
import { LoadError } from '@/components/LoadError';
import { Loading } from '@/components/Loading';
import { Note } from '@/components/Note';
import { Screen } from '@/components/Screen';
import { useAlerts, useMarkSeen } from '@/features/alerts';
import { call, openMap } from '@/lib/phone';
import { clock, dayAndClock } from '@/lib/time';

/** What a trusted contact sees when someone sends them an SOS. */
export default function SosAlert() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, isFetching, refetch } = useAlerts();
  const seen = useMarkSeen(id);
  const alert = data?.alerts.find((a) => a.id === id);

  if (!alert) {
    return (
      <Screen kind="page">
        {error ? (
          <LoadError title="This alert didn't load" error={error} onRetry={refetch} retrying={isFetching} />
        ) : data ? (
          <Card title="This alert has ended">It is no longer shared with you.</Card>
        ) : (
          <Loading />
        )}
      </Screen>
    );
  }

  const { from, location } = alert;
  if (!alert.active) {
    return (
      <Screen kind="page" title={from.name}>
        <Card tone="safe" title={`${from.name} says they are safe`}>
          {`The SOS from ${dayAndClock(alert.createdAt)} ended${alert.resolvedAt ? ` at ${clock(alert.resolvedAt)}` : ''}.`}
        </Card>
        <Button label={`Call ${from.name}`} icon="phone" variant="secondary" onPress={() => call(from.phone)} />
      </Screen>
    );
  }

  // Calling or opening the map also shows that the alert was seen.
  const markSeen = () => {
    if (!alert.seenAt && !seen.isPending) seen.mutate();
  };
  return (
    <Screen kind="page" title={`${from.name} needs help`} subtitle={`SOS sent ${dayAndClock(alert.createdAt)}`}>
      {error ? <LoadError title="No connection" error={error} onRetry={refetch} retrying={isFetching} /> : null}
      <Button
        label={`Call ${from.name}`}
        icon="phone"
        variant="danger"
        onPress={() => {
          markSeen();
          void call(from.phone);
        }}
      />
      {location ? (
        <Card title="Last known location">
          <AppText variant="small" color="textMuted">
            From {dayAndClock(location.at)}
            {location.accuracy === null ? '' : `, correct to about ${Math.round(location.accuracy)} m`}
          </AppText>
          <Button
            label="Open in Google Maps"
            icon="map-pin"
            onPress={() => {
              markSeen();
              void openMap(location);
            }}
          />
        </Card>
      ) : (
        <Card title="No location yet">{`${from.name}'s phone hasn't sent a location. Call to ask where they are.`}</Card>
      )}
      <FormError error={seen.error} />
      {alert.seenAt ? (
        <Card tone="safe" title={`${from.name} can see that you saw this`}>{`Seen at ${clock(alert.seenAt)}.`}</Card>
      ) : (
        <Button label="I've seen this" icon="check" variant="secondary" busy={seen.isPending} onPress={markSeen} />
      )}
      <Note>Emergency services have not been contacted. If they are in danger, call the local emergency number.</Note>
    </Screen>
  );
}
