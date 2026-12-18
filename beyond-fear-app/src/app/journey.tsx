import { randomUUID } from 'expo-crypto';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Field } from '@/components/Field';
import { FindMe, useFindMe } from '@/components/FindMe';
import { FormError } from '@/components/FormError';
import { ListRow } from '@/components/ListRow';
import { LiveMap, MapBox } from '@/components/LiveMap';
import { LoadError } from '@/components/LoadError';
import { Loading } from '@/components/Loading';
import { LocationProblem } from '@/components/LocationProblem';
import { Note } from '@/components/Note';
import { Screen } from '@/components/Screen';
import { SectionTitle } from '@/components/SectionTitle';
import { useContacts } from '@/features/contacts';
import {
  shareFromThisPhone,
  stopJourney,
  useJourney,
  useSharing,
  useStartJourney,
  type Journey,
} from '@/features/journey';
import { useLocation } from '@/features/location';
import { errorMessage } from '@/lib/api';
import { useSecondsFrom } from '@/lib/seconds';
import { ago, clock } from '@/lib/time';

const TITLE = 'Live Location';

export default function LiveLocation() {
  const { data, error, isFetching, refetch } = useJourney();
  if (data?.journey) return <Running journey={data.journey} />;
  if (data) return <Setup />;
  return (
    <Screen kind="page" title={TITLE}>
      {error ? (
        <LoadError title="Live Location didn't load" error={error} onRetry={refetch} retrying={isFetching} />
      ) : (
        <Loading />
      )}
    </Screen>
  );
}

function Setup() {
  const { data, error, isFetching, refetch } = useContacts();
  const finder = useFindMe();
  const justEnded = useSharing((state) => state.justEnded);
  const start = useStartJourney();
  const [id] = useState(randomUUID);
  const [destination, setDestination] = useState('');
  const [chosen, setChosen] = useState<string[]>([]);
  const [tried, setTried] = useState(false);

  useEffect(() => () => useSharing.setState({ justEnded: false }), []);

  const connected = data?.contacts.filter((contact) => contact.linked) ?? [];
  const others = data?.contacts.filter((contact) => !contact.linked) ?? [];
  const contactIds = connected.map((contact) => contact.id).filter((contactId) => chosen.includes(contactId));

  const begin = async () => {
    setTried(true);
    if (!destination.trim() || contactIds.length === 0) return;
    // Asks for permission, and shows what is wrong when there is no location.
    if (!finder.reading || finder.problem) await finder.find();
    const { problem } = useLocation.getState();
    // Without permission nothing could ever be shared. A weak signal can still get better.
    if (problem === 'denied' || problem === 'off') return;
    start.mutate({ id, destination, contactIds });
  };

  return (
    <Screen
      kind="page"
      title={TITLE}
      subtitle="Share your journey with people you trust."
      footer={
        <>
          <FormError error={start.error} />
          <Button
            label="Start sharing"
            icon="map-pin"
            busy={finder.finding || start.isPending}
            disabled={connected.length === 0}
            onPress={() => void begin()}
          />
        </>
      }
    >
      {justEnded ? (
        <Card tone="safe" title="Your journey has ended">
          Your contacts no longer see your location.
        </Card>
      ) : null}

      {finder.reading ? <LiveMap place={finder.reading} label="You are here" /> : null}
      <FindMe finder={finder} />

      <Field
        label="Where are you going?"
        placeholder="Such as Home"
        value={destination}
        onChangeText={setDestination}
        maxLength={80}
        error={tried && !destination.trim() ? 'Enter where you are going.' : undefined}
      />

      <SectionTitle>Who can follow you?</SectionTitle>
      {error && !data ? (
        <LoadError title="Your contacts didn't load" error={error} onRetry={refetch} retrying={isFetching} />
      ) : null}
      {!data && !error ? <Loading label="Loading your contacts…" /> : null}
      {tried && connected.length > 0 && contactIds.length === 0 ? (
        <Card tone="danger">Choose at least one contact.</Card>
      ) : null}
      {data && connected.length === 0 ? (
        <Card title="Nobody can follow you yet">
          Only contacts who are connected in the app can see a journey. Add a contact, then give them a code.
        </Card>
      ) : null}
      {connected.map((contact) => {
        const checked = chosen.includes(contact.id);
        return (
          <ListRow
            key={contact.id}
            title={contact.name}
            detail={contact.phone}
            checked={checked}
            onPress={() => setChosen(checked ? chosen.filter((c) => c !== contact.id) : [...chosen, contact.id])}
          />
        );
      })}
      {others.map((contact) => (
        <ListRow
          key={contact.id}
          title={contact.name}
          detail="Not connected in the app. Tap to make a code"
          onPress={() => router.push({ pathname: '/contact/[id]', params: { id: contact.id } })}
        />
      ))}
      {data?.contacts.length === 0 ? (
        <Button
          label="Add trusted contact"
          icon="plus"
          variant="secondary"
          onPress={() => router.push('/contact/new')}
        />
      ) : null}

      <Note>
        Your location is shared only with the people you choose, only until you stop, and only while this app is open.
      </Note>
    </Screen>
  );
}

function Running({ journey }: { journey: Journey }) {
  const { id, destination, contacts, location } = journey;
  const { mine, waiting, stopError } = useSharing();
  const reading = useLocation((state) => state.reading);
  const fromHere = mine?.id === id;
  const stopping = fromHere && mine.stopping;
  const place = (fromHere ? reading : null) ?? location;
  const names = contacts.map((contact) => contact.name).join(', ');

  const confirmStop = () =>
    Alert.alert('Stop sharing?', 'Your contacts will no longer see where you are.', [
      { text: 'Keep sharing', style: 'cancel' },
      { text: 'Stop sharing', onPress: () => void stopJourney(id) },
    ]);

  return (
    <Screen
      kind="page"
      title={TITLE}
      subtitle={`Going to ${destination}. Keep the app open, so your contacts can follow you.`}
      footer={
        <>
          <Button label="Stop sharing" variant="secondary" busy={stopping} onPress={confirmStop} />
          <Button label="Emergency SOS" icon="alert-triangle" variant="danger" onPress={() => router.push('/sos')} />
        </>
      }
    >
      {stopping ? (
        <Card tone={stopError ? 'danger' : 'plain'} title="Ending your journey…">
          {stopError
            ? `${errorMessage(stopError)} This phone has stopped sending, but your contacts still see your last location. The app keeps trying.`
            : 'Telling the server to stop sharing.'}
        </Card>
      ) : null}
      {fromHere ? null : (
        <Card tone="danger" title="This phone isn't sending your location">
          <AppText variant="small">
            The journey was started on another phone, or before you signed out. Your contacts see the last location that
            was sent.
          </AppText>
          <Button label="Share from this phone" variant="secondary" onPress={() => void shareFromThisPhone(id)} />
        </Card>
      )}

      {place ? (
        <LiveMap place={place} label="You are here" />
      ) : (
        <MapBox>
          <Loading label="Finding your location…" />
        </MapBox>
      )}

      {names ? (
        <Card tone="info" title={`Shared with ${names}`}>
          {location ? <LastSent at={location.at} /> : 'Your location has not been sent yet.'}
        </Card>
      ) : (
        <Card tone="danger" title="Nobody can see this journey">
          The contacts you chose are no longer connected. Stop sharing, then choose someone else.
        </Card>
      )}
      {waiting > 0 && !stopping ? (
        <Card tone="danger" title="No connection right now">
          Your contacts don’t see where you are now. The app keeps your way on this phone and sends it when you are
          connected again.
        </Card>
      ) : null}
      {fromHere && !stopping ? <LocationProblem sharing /> : null}

      <Note>Emergency services are not watching your journey. In danger, call your local emergency number.</Note>
    </Screen>
  );
}

function LastSent({ at }: { at: string }) {
  const seconds = useSecondsFrom(new Date(at).getTime());
  return (
    <AppText variant="small" color="textMuted">
      Last location sent: {clock(at)}, {ago(seconds)}
    </AppText>
  );
}
