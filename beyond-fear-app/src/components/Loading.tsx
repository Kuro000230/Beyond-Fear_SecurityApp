import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { colors, space } from '@/theme';
import { AppText } from './AppText';

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <View style={styles.row} accessibilityLiveRegion="polite">
      <ActivityIndicator color={colors.primary} />
      <AppText variant="small" color="textMuted">
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.sm },
});
