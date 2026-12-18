import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import { colors, radius, space, tapHeight } from '@/theme';
import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

const variants = {
  primary: { background: 'primary', label: 'onPrimary', border: 'primary' },
  secondary: { background: 'surface', label: 'text', border: 'controlBorder' },
  danger: { background: 'danger', label: 'onDanger', border: 'danger' },
} as const;

type Props = {
  label: string;
  onPress: () => void;
  variant?: keyof typeof variants;
  icon?: IconName;
  disabled?: boolean;
  /** Shows a spinner and blocks a second tap. */
  busy?: boolean;
};

export function Button({ label, onPress, variant = 'primary', icon, disabled = false, busy = false }: Props) {
  const look = variants[variant];
  const blocked = disabled || busy;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: blocked, busy }}
      disabled={blocked}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: colors[look.background], borderColor: colors[look.border] },
        pressed && (variant === 'secondary' ? styles.pressedLight : styles.pressed),
        blocked && styles.blocked,
      ]}
    >
      {busy ? <ActivityIndicator color={colors[look.label]} /> : icon ? <Icon name={icon} color={look.label} /> : null}
      <AppText variant="button" color={look.label} style={styles.label}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: tapHeight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderWidth: 1,
    borderRadius: radius.md,
  },
  pressed: { opacity: 0.8 },
  pressedLight: { backgroundColor: colors.primarySoft },
  blocked: { opacity: 0.5 },
  label: { flexShrink: 1, textAlign: 'center' },
});
