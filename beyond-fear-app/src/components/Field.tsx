import { useState } from 'react';
import { Platform, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { colors, fonts, radius, tapHeight, text } from '@/theme';
import { AppText } from './AppText';

/** On iPhone this also colours the cursor, and the phone makes the marked area lighter by itself. */
const selectionColor = Platform.OS === 'ios' ? colors.primary : colors.primaryLight;

type Props = TextInputProps & { label: string; hint?: string; error?: string };

export function Field({ label, hint, error, style, ...props }: Props) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      <AppText variant="label">{label}</AppText>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={error ?? hint}
        placeholderTextColor={colors.textMuted}
        cursorColor={colors.primary}
        selectionHandleColor={colors.primary}
        selectionColor={selectionColor}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[styles.input, focused && styles.inputFocused, error ? styles.inputError : null, style]}
        {...props}
      />
      {error ? (
        <AppText variant="small" color="dangerText" accessibilityLiveRegion="polite">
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
  field: { gap: 6 },
  input: {
    minHeight: tapHeight,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: colors.controlBorder,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    color: colors.text,
    fontFamily: fonts.strong,
    fontSize: text.body.fontSize,
  },
  inputFocused: { borderColor: colors.primary },
  inputError: { borderColor: colors.danger },
});
