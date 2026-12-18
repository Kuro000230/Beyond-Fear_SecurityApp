import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { Note } from '@/components/Note';
import { Screen } from '@/components/Screen';
import { useContacts } from '@/features/contacts';
import { endFakeCall } from '@/features/fake-call';
import { refreshLocation } from '@/features/location';
import { startSos } from '@/features/sos';
import { colors, fonts, radius, space } from '@/theme';

const SECONDS = 5;

export default function ConfirmSos() {
  const { data } = useContacts();

  // A fake call must not start to ring over a real SOS.
  useEffect(endFakeCall, []);
  const names = data?.contacts.filter((contact) => contact.receivesSos).map((contact) => contact.name);

  // Only stops for someone who certainly has nobody to alert. If the list hasn't loaded, the server still knows it.
  if (names?.length === 0) return <NobodyToAlert hasContacts={Boolean(data?.contacts.length)} />;
  return <Countdown names={names} />;
}

function Countdown({ names }: { names?: string[] }) {
  const [left, setLeft] = useState(SECONDS);

  // Starts looking for the location now, without a question that could cover the Cancel button.
  useEffect(() => void refreshLocation({ ask: false }), []);

  useEffect(() => {
    if (left === 0) {
      send();
      return;
    }
    const timer = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(timer);
  }, [left]);

  return (
    <Screen kind="page" title="Confirm SOS" subtitle="Your alert is sent when the countdown ends.">
      <View style={styles.box} accessible accessibilityRole="timer" accessibilityLabel={`Sending in ${left} seconds`}>
        <Icon name="alert-triangle" size={30} color="dangerText" />
        <AppText color="dangerText" style={styles.number}>
          {left}
        </AppText>
        <AppText variant="label" color="dangerText">
          {left === 1 ? 'Second remaining' : 'Seconds remaining'}
        </AppText>
      </View>
      <Note>
        {names
          ? `This alert is for ${names.join(', ')}. Emergency services are not contacted.`
          : 'This alert is for your trusted contacts. Emergency services are not contacted.'}
      </Note>
      <Button label="Send SOS now" variant="danger" onPress={send} />
      <Button label="Cancel SOS" variant="secondary" onPress={() => router.back()} />
    </Screen>
  );
}

function send() {
  startSos();
  router.replace('/sos-active');
}

function NobodyToAlert({ hasContacts }: { hasContacts: boolean }) {
  return (
    <Screen kind="page" title="Nobody to alert yet">
      <Card tone="danger" title="This SOS can't reach anyone">
        {hasContacts
          ? '“Receive SOS alerts” is off for all your contacts. If you are in danger now, call the police.'
          : 'You have no trusted contacts yet. If you are in danger now, call the police.'}
      </Card>
      <Button
        label="Police and ambulance numbers"
        icon="phone"
        variant="danger"
        onPress={() => router.push('/emergency-call')}
      />
      {hasContacts ? (
        <Button label="Choose who gets alerts" onPress={() => router.dismissTo('/contacts')} />
      ) : (
        <Button label="Add trusted contact" icon="plus" onPress={() => router.replace('/contact/new')} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  box: {
    minHeight: 172,
    paddingVertical: space.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.xl,
    backgroundColor: colors.dangerSoft,
  },
  number: { fontFamily: fonts.displayBold, fontSize: 62, lineHeight: 72 },
});
