import { StyleSheet } from 'react-native';
import { space } from '@/theme';
import { AppText } from './AppText';

/** The heading of one part of a screen. The space above it keeps it with the content below. */
export function SectionTitle({ children }: { children: string }) {
  return (
    <AppText variant="heading" style={styles.title}>
      {children}
    </AppText>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: space.sm },
});
