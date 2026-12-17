import { useKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import { Alert } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { CallButton } from '@/components/CallButton';
import { Card } from '@/components/Card';
import { FormError } from '@/components/FormError';
import { ListRow } from '@/components/ListRow';
import { Loading } from '@/components/Loading';
import { LocationProblem } from '@/components/LocationProblem';
import { Note } from '@/components/Note';
import { Screen } from '@/components/Screen';
import { useContacts } from '@/features/contacts';
import { useLocation } from '@/features/location';
import { useUser } from '@/features/session';
import { openSosSms, useCurrentSos, useMySos, useStopSos, type Sos } from '@/features/sos';
import { errorMessage } from '@/lib/api';
import { openMap } from '@/lib/phone';
import { clock } from '@/lib/time';

export default function ActiveSos() {
  const { pending, active, loading } = useCurrentSos();
  if (pending || active) return <Running active={active} />;
  return (
    <Screen kind="page" title={loading ? undefined : 'SOS ended'}>
      {loading ? <Loading /> : <Ended />}
    </Screen>
  );
}

type Person = { id: string; name: string; phone: string; inApp: boolean; seenAt: string | null };

function Running({ active }: { active?: Sos }) {
  useKeepAwake('sos', { suppressDeactivateWarnings: true });
  const user = useUser();
  const { pending } = useCurrentSos();
  const { data } = useContacts();
  const stop = useStopSos();
  const reading = useLocation((state) => state.reading);
  const { error: connectionError } = useMySos();

  // Until the server answers, the contacts saved on this phone still make the SMS and calls possible.
  const people: Person[] =
    active?.recipients ??
    (data?.contacts ?? [])
      .filter((contact) => contact.receivesSos)
      .map(({ id, name, phone }) => ({ id, name, phone, inApp: false, seenAt: null }));
  const place = reading ?? active?.location ?? null;

  const confirmSafe = () =>
    Alert.alert('Are you safe now?', 'This ends your SOS and tells your contacts that you are safe.', [
      { text: 'Not yet', style: 'cancel' },
      { text: "I'm safe", onPress: () => stop.mutate(active?.id) },
    ]);

  return (
    <Screen
      kind="page"
      title="Emergency alert"
      subtitle={
        pending
          ? 'Keep the app open until your SOS is sent.'
          : 'Your SOS is active. Keep the app open, so your contacts can see where you are.'
      }
      footer={
        <>
          <FormError error={stop.error} />
          <Button
            label="I'm safe"
            icon="check"
            variant="secondary"
            busy={stop.isPending || pending?.stopping}
            onPress={confirmSafe}
          />
        </>
      }
    >
      {pending ? <Sending stopping={pending.stopping} error={pending.error} /> : active ? <Sent sos={active} /> : null}
      {active && connectionError ? (
        <Card tone="danger" title="No connection right now">
          Your contacts may not see where you are now. The app keeps trying.
        </Card>
      ) : null}

      <Button
        label="Open SMS to your contacts"
        icon="message-square"
        variant="danger"
        disabled={people.length === 0}
        onPress={() =>
          openSosSms({ name: user?.name ?? '', phones: people.map(({ phone }) => phone), place, sosId: active?.id })
        }
      />
      <AppText variant="small" color="textMuted">
        The message is already written. You must press send yourself.
      </AppText>

      {people.map((person) => (
        <ListRow
          key={person.id}
          title={person.name}
          detail={person.phone}
          status={active ? personStatus(person) : undefined}
          statusColor={person.seenAt ? 'safe' : 'textMuted'}
          action={<CallButton name={person.name} phone={person.phone} />}
        />
      ))}

      <MyLocation active={active} />
      <Note>Emergency services have not been contacted. In danger, call them yourself.</Note>
      <Button
        label="Police and ambulance numbers"
        icon="phone"
        variant="secondary"
        onPress={() => router.push('/emergency-call')}
      />
    </Screen>
  );
}

function personStatus({ inApp, seenAt }: Person) {
  if (seenAt) return `Seen at ${clock(seenAt)}`;
  return inApp ? 'Alerted in the app. Not seen yet' : 'Does not use the app. Send the SMS or call';
}

/** The server has not confirmed anything yet, so this never says that anyone was alerted. */
function Sending({ stopping, error }: { stopping: boolean; error: unknown }) {
  if (stopping) {
    return (
      <Card title="Ending your SOS…">
        {error
          ? `${errorMessage(error)} Your contacts may still think you need help. The app keeps trying.`
          : 'Telling your contacts that you are safe.'}
      </Card>
    );
  }
  if (!error) return <Card title="Sending your SOS…">Waiting for the server to confirm it.</Card>;
  return (
    <Card tone="danger" title="Not sent yet">
      {`${errorMessage(error)} The app keeps trying. Don't wait for it: send the SMS or call someone now.`}
    </Card>
  );
}

function Sent({ sos }: { sos: Sos }) {
  const alerted = sos.recipients.filter((person) => person.inApp).map((person) => person.name);
  if (alerted.length > 0) {
    const everyone = alerted.length === sos.recipients.length;
    const who = everyone
      ? 'Your trusted contacts were'
      : `${alerted.join(', ')} ${alerted.length === 1 ? 'was' : 'were'}`;
    return (
      <Card tone="safe" title={`${who} alerted in the app`}>
        {`Sent at ${clock(sos.createdAt)}. They only see it while the app is open on their phone, so send the SMS and call too.`}
      </Card>
    );
  }
  return (
    <Card tone="danger" title="Nobody was alerted in the app">
      None of these contacts use the app yet. Send the SMS or call them now.
    </Card>
  );
}

function MyLocation({ active }: { active?: Sos }) {
  const { problem, reading } = useLocation();
  const shared = active?.location;

  return (
    <>
      <LocationProblem sharing />
      {shared ? (
        <Card title="Your shared location">
          <AppText variant="small" color="textMuted">
            Last updated at {clock(shared.at)}
            {shared.accuracy === null ? '' : `, correct to about ${Math.round(shared.accuracy)} m`}
          </AppText>
          <Button label="See it on the map" icon="map-pin" variant="secondary" onPress={() => openMap(shared)} />
        </Card>
      ) : problem ? null : reading ? (
        <Card title="Your location is ready">
          {`Found at ${clock(reading.at)}. It is in the SMS, and goes to your contacts with the SOS.`}
        </Card>
      ) : (
        <Loading label="Finding your location…" />
      )}
    </>
  );
}

function Ended() {
  return (
    <>
      <Card tone="safe" title="Your SOS is off">
        Anyone who was alerted in the app can see that you are safe. If you sent an SMS or called, tell those people
        too.
      </Card>
      <Button label="Back to Home" onPress={() => router.dismissTo('/')} />
    </>
  );
}
