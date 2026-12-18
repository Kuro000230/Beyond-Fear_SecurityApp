import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useCurrentSos } from '@/features/sos';
import { colors, fonts } from '@/theme';
import { AppText } from './AppText';
import { Icon } from './Icon';

/** 1.5 times the first size, so it is easy to find and hit. */
const SIZE = 84;

/** The large round SOS button in the middle of the tab bar. It opens the countdown, or the SOS that is already on. */
export function SosTabButton() {
  const { pending, active } = useCurrentSos();
  const on = Boolean(pending ?? active);
  return (
    <View style={styles.place}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={on ? 'Your SOS is on' : 'Emergency SOS'}
        onPress={() => router.push(on ? '/sos-active' : '/sos')}
        style={({ pressed }) => [styles.circle, pressed && styles.pressed]}
      >
        <Icon name="alert-triangle" size={30} color="onDanger" />
        <AppText color="onDanger" style={styles.label}>
          SOS
        </AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  /** Its own fixed width in the tab bar, a little narrower than the circle, so the other tabs keep their room. */
  place: { width: 72, alignItems: 'center' },
  circle: {
    width: SIZE,
    height: SIZE,
    marginTop: -50,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: colors.surface,
    borderRadius: SIZE / 2,
    backgroundColor: colors.danger,
    shadowColor: colors.danger,
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  pressed: { opacity: 0.85 },
  label: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 22 },
});
