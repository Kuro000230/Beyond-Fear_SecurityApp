import { Pressable, StyleSheet } from 'react-native';
import { call } from '@/lib/phone';
import { colors, radius, tapHeight } from '@/theme';
import { Icon } from './Icon';

/** A round phone button for a list of people. */
export function CallButton({ name, phone, onPress }: { name: string; phone: string; onPress?: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Call ${name}`}
      onPress={() => {
        onPress?.();
        void call(phone);
      }}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Icon name="phone" color="primary" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: tapHeight,
    height: tapHeight,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
  },
  pressed: { opacity: 0.7 },
});
