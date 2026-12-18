import { StyleSheet, View } from 'react-native';
import { colors, radius } from '@/theme';
import { AppText } from './AppText';
import { ShieldIcon } from './Logo';

/** A short fact the user should know, in a light purple box. */
export function Note({ children }: { children: string }) {
  return (
    <View style={styles.note}>
      <ShieldIcon color="textMuted" />
      <AppText variant="small" color="textMuted" style={styles.words}>
        {children}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  note: { flexDirection: 'row', gap: 9, padding: 12, borderRadius: radius.md, backgroundColor: colors.primaryTint },
  words: { flex: 1 },
});
