import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Alert, Linking, Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Note } from '@/components/Note';
import { Screen } from '@/components/Screen';
import { useJourney } from '@/features/journey';
import { logout, useUser } from '@/features/session';
import { colors, radius, tapHeight } from '@/theme';

export default function Profile() {
  const user = useUser();
  const { data } = useJourney();
  const { mutate, isPending } = useMutation({ mutationFn: logout });
  const confirm = () =>
    Alert.alert(
      'Sign out?',
      "You won't be able to send an SOS from this phone until you sign in again." +
        (data?.journey
          ? ' Your journey is still on, and your contacts keep seeing your last location. Stop it first if you have arrived.'
          : ''),
      [
        { text: 'Stay signed in', style: 'cancel' },
        { text: 'Sign out', style: 'destructive', onPress: () => mutate() },
      ],
    );

  if (!user) return null;
  return (
    <Screen title="Profile & Settings" subtitle="Your details and how the app works for you.">
      <View style={[styles.box, styles.person]}>
        <Avatar name={user.name} />
        <View style={styles.words}>
          <AppText variant="label">{user.name}</AppText>
          <AppText variant="small" color="textMuted">
            {user.email}
          </AppText>
          <AppText variant="small" color="textMuted">
            {user.phone}
          </AppText>
        </View>
        <Button label="Edit" variant="secondary" onPress={() => router.push('/edit-profile')} />
      </View>

      <View style={styles.box}>
        <Row label="Manage trusted contacts" onPress={() => router.navigate('/contacts')} />
        <View style={styles.line} />
        <Row label="SOS history" onPress={() => router.push('/sos-history')} />
        <View style={styles.line} />
        <Row label="App permissions" onPress={() => Linking.openSettings()} />
      </View>

      <Note>Your location is shared only during an SOS or a journey you start, and only with people you choose.</Note>
      <Button label="Sign out" variant="secondary" busy={isPending} onPress={confirm} />
    </Screen>
  );
}

function Row({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <AppText variant="label" style={styles.words}>
        {label}
      </AppText>
      <Icon name="chevron-right" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },
  person: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  words: { flex: 1 },
  row: { minHeight: tapHeight, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12 },
  pressed: { backgroundColor: colors.primarySoft },
  line: { height: 1, marginHorizontal: 12, backgroundColor: colors.border },
});
