import { Pressable, StyleSheet, View } from 'react-native';
import { colors, radius, tapHeight } from '@/theme';
import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

type Props<Key extends string> = {
  options: readonly { key: Key; label: string; icon?: IconName }[];
  selected: Key | null;
  onSelect: (key: Key) => void;
};

/** Pick one of a few choices. */
export function Chips<Key extends string>({ options, selected, onSelect }: Props<Key>) {
  return (
    <View accessibilityRole="radiogroup" style={styles.row}>
      {options.map(({ key, label, icon }) => {
        const on = key === selected;
        return (
          <Pressable
            key={key}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            onPress={() => onSelect(key)}
            style={[styles.chip, on && styles.on]}
          >
            {icon ? <Icon name={icon} size={16} color={on ? 'onPrimary' : 'primary'} /> : null}
            <AppText variant="label" color={on ? 'onPrimary' : 'text'}>
              {label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: tapHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
  },
  on: { borderColor: colors.primary, backgroundColor: colors.primary },
});
