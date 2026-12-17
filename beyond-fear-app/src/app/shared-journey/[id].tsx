import { router, useLocalSearchParams } from 'expo-router';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { LiveMap, MapBox } from '@/components/LiveMap';
import { LoadError } from '@/components/LoadError';
import { Loading } from '@/components/Loading';
import { Note } from '@/components/Note';
import { Screen } from '@/components/Screen';
import { useSharedJourney } from '@/features/journey';
import { call, openMap } from '@/lib/phone';
import { useSecondsFrom } from '@/lib/seconds';
import { ago, clock } from '@/lib/time';

/** The phone sends a place every 30 seconds, so a gap this long means something is different. */
const LATE_SECONDS = 120;

/** What a trusted contact sees while someone shares a journey with them. */
export default function SharedJourney() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, over, isFetching, refetch } = useSharedJourney(id);

  if (over) {
    return (
      <Screen kind="page" title="This journey has ended">
        <Card>You no longer see their location. The app doesn’t know whether they arrived safely, so ask them.</Card>
        {data ? <Button label={`Call ${data.from.name}`} icon="phone" onPress={() => call(data.from.phone)} /> : null}
        <Button label="Back to Home" variant="secondary" onPress={() => router.dismissTo('/')} />
      </Screen>
    );
  }
  if (!data) {
    return (
      <Screen kind="page">
        {error ? (
          <LoadError title="This journey didn't load" error={error} onRetry={refetch} retrying={isFetching} />
        ) : (
          <Loading />
        )}
      </Screen>
    );
  }

  const { from, destination, startedAt, location, path } = data;
  return (
    <Screen
      kind="page"
      title={`${from.name}'s journey`}
      subtitle={`Going to ${destination}. Started at ${clock(startedAt)}.`}
    >
      {error ? <LoadError title="No connection" error={error} onRetry={refetch} retrying={isFetching} /> : null}
      {location ? (
        <>
          <LiveMap place={location} path={path} label={from.name} />
          <LastSeen at={location.at} accuracy={location.accuracy} />
        </>
      ) : (
        <MapBox>
          <Loading label={`Waiting for ${from.name}'s first location…`} />
        </MapBox>
      )}
      <Button label={`Call ${from.name}`} icon="phone" onPress={() => call(from.phone)} />
      {location ? (
        <Button label="Open in Google Maps" icon="map-pin" variant="secondary" onPress={() => openMap(location)} />
      ) : null}
      <Note>A journey is not an SOS. If you are worried, call them.</Note>
    </Screen>
  );
}

function LastSeen({ at, accuracy }: { at: string; accuracy: number | null }) {
  const seconds = useSecondsFrom(new Date(at).getTime());
  const late = seconds > LATE_SECONDS;
  return (
    <Card
      tone={late ? 'danger' : 'info'}
      title={late ? `No new location since ${clock(at)}` : `Updated ${ago(seconds)}`}
    >
      <AppText variant="small" color={late ? 'text' : 'textMuted'}>
        {late
          ? 'Their phone may have no signal, or the app may be closed. Call to check.'
          : `Location from ${clock(at)}${accuracy === null ? '' : `, correct to about ${Math.round(accuracy)} m`}`}
      </AppText>
    </Card>
  );
}
