import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { colors, radius, space, tapHeight, text } from '@/theme';
import { AppText } from './AppText';

type Props = TextInputProps & { label: string; hint?: string; error?: string };

export function Field({ label, hint, error, style, ...props }: Props) {
  return (
    <View style={styles.field}>
      <AppText variant="label">{label}</AppText>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={error ?? hint}
        placeholderTextColor={colors.textMuted}
        style={[styles.input, error ? styles.inputError : null, style]}
        {...props}
      />
      {error ? (
        <AppText variant="small" color="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="small" color="textMuted">
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: space.xs },
  input: {
    minHeight: tapHeight,
    paddingHorizontal: space.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: text.body.fontSize,
  },
  inputError: { borderColor: colors.danger },
});
