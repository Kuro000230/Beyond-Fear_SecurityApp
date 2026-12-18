import { Pressable, StyleSheet, View } from 'react-native';
import { colors, radius, space, tapHeight } from '@/theme';
import { AppText } from './AppText';

type Props<Key extends string> = {
  options: readonly { key: Key; label: string }[];
  selected: Key;
  onSelect: (key: Key) => void;
};

/** Switches between two lists on the same screen. */
export function Segments<Key extends string>({ options, selected, onSelect }: Props<Key>) {
  return (
    <View accessibilityRole="tablist" style={styles.box}>
      {options.map(({ key, label }) => {
        const on = key === selected;
        return (
          <Pressable
            key={key}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onSelect(key)}
            style={({ pressed }) => [styles.option, (on || pressed) && styles.on]}
          >
            <AppText variant="label" color={on ? 'primary' : 'textMuted'} style={styles.label}>
              {label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    gap: space.xs,
    padding: space.xs,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md + space.xs,
    backgroundColor: colors.surface,
  },
  option: {
    flex: 1,
    minHeight: tapHeight,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    borderRadius: radius.md,
  },
  on: { backgroundColor: colors.primarySoft },
  label: { textAlign: 'center' },
});
