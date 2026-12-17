import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, radius, tapHeight } from '@/theme';
import { AppText } from './AppText';
import { Avatar } from './Avatar';
import { Icon, type IconName } from './Icon';

type Props = {
  /** For a row that is not a person. People get their initials. */
  icon?: IconName;
  title: string;
  detail: string;
  status?: string;
  statusColor?: 'textMuted' | 'safe';
  /** A button at the end of the row, such as Call. */
  action?: ReactNode;
  /** More about the person, below the row. */
  children?: ReactNode;
  /** Without this, the row only shows information. */
  onPress?: () => void;
  /** Makes the row a box to tick. */
  checked?: boolean;
};

/** One person, or one thing to choose, in a list. */
export function ListRow({
  icon,
  title,
  detail,
  status,
  statusColor = 'textMuted',
  action,
  children,
  onPress,
  checked,
}: Props) {
  const ticks = checked !== undefined;
  return (
    <View style={styles.box}>
      <Pressable
        accessibilityRole={ticks ? 'checkbox' : onPress ? 'button' : undefined}
        accessibilityState={ticks ? { checked } : undefined}
        disabled={!onPress}
        onPress={onPress}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      >
        {icon ? (
          <View style={styles.icon}>
            <Icon name={icon} color="primary" />
          </View>
        ) : (
          <Avatar name={title} />
        )}
        <View style={styles.words}>
          <AppText variant="label">{title}</AppText>
          <AppText variant="small" color="textMuted">
            {detail}
          </AppText>
          {status ? (
            <AppText variant="small" color={statusColor}>
              {status}
            </AppText>
          ) : null}
        </View>
        {ticks ? (
          <Icon name={checked ? 'check-square' : 'square'} size={22} color={checked ? 'primary' : 'textMuted'} />
        ) : onPress ? (
          <Icon name="chevron-right" />
        ) : null}
        {action}
      </Pressable>
      {children}
    </View>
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
  row: {
    minHeight: tapHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    padding: 12,
  },
  pressed: { backgroundColor: colors.primarySoft },
  icon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
    backgroundColor: colors.primarySoft,
  },
  words: { flex: 1 },
});
