import { getPermissionsAsync, type NotificationPermissionsStatus } from 'expo-notifications';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Field } from '@/components/Field';
import { Note } from '@/components/Note';
import { Screen } from '@/components/Screen';
import {
  allowNotifications,
  DELAY_SECONDS,
  endFakeCall,
  setCaller,
  startFakeCall,
  useFakeCall,
} from '@/features/fake-call';
import { useSecondsFrom } from '@/lib/seconds';
import { colors, fonts, radius } from '@/theme';

export default function FakeCall() {
  const { step, caller, ringsAt } = useFakeCall();
  const waiting = step === 'waiting';

  return (
    <Screen
      kind="page"
      title="Fake Call"
      subtitle={`Get an incoming call in ${DELAY_SECONDS} seconds, as a reason to leave.`}
    >
      <Note>The call appears inside Beyond fear only. No one is dialed.</Note>
      {waiting ? (
        <>
          <SecondsLeft ringsAt={ringsAt} />
          <Button label="Cancel timer" variant="secondary" onPress={endFakeCall} />
        </>
      ) : (
        <>
          <Field label="Caller name" value={caller} onChangeText={setCaller} maxLength={40} />
          <Button label={`Start ${DELAY_SECONDS}-second timer`} icon="clock" onPress={startFakeCall} />
        </>
      )}
      <AppText variant="small" color="textMuted">
        Keep the app open for the full call screen. The ringtone uses your media volume. On silent, the phone only
        vibrates.
      </AppText>
      <NotificationSetup />
    </Screen>
  );
}

function SecondsLeft({ ringsAt }: { ringsAt: number }) {
  const left = Math.ceil(useSecondsFrom(ringsAt));
  return (
    <View
      style={styles.box}
      accessible
      accessibilityRole="timer"
      accessibilityLabel={`Your call comes in ${left} seconds`}
    >
      <AppText color="primary" style={styles.number}>
        {left}
      </AppText>
      <AppText variant="label">Seconds until your call</AppText>
    </View>
  );
}

/** Asked here, not when the timer starts, so the question never appears in front of other people. */
function NotificationSetup() {
  const [permission, setPermission] = useState<NotificationPermissionsStatus>();
  useEffect(() => void getPermissionsAsync().then(setPermission, () => {}), []);
  if (!permission || permission.granted || !permission.canAskAgain) return null;
  return (
    <Card title="If you leave the app">
      <AppText variant="small" color="textMuted">
        Allow notifications, and the call comes as a notification when the app is not on screen. It can be a little
        late.
      </AppText>
      <Button
        label="Allow notifications"
        variant="secondary"
        onPress={() => void allowNotifications().then(setPermission, () => {})}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  box: {
    minHeight: 121,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
  },
  number: { fontFamily: fonts.displayBold, fontSize: 50, lineHeight: 58 },
});
