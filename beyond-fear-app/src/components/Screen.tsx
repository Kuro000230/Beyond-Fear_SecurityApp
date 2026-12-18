import { HeaderHeightContext } from 'expo-router/react-navigation';
import { use, type ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { colors, space } from '@/theme';
import { AppText } from './AppText';

/** Which sides the screen itself must keep clear of the phone's own bars. */
const edges: Record<'tab' | 'page' | 'full', Edge[]> = {
  tab: ['top', 'left', 'right'],
  page: ['bottom', 'left', 'right'],
  full: ['top', 'bottom', 'left', 'right'],
};

type Props = {
  /** tab: above the tab bar. page: below a header with a back button. full: neither. */
  kind?: keyof typeof edges;
  title?: string;
  subtitle?: string;
  /** Stays at the top, above the part that scrolls. */
  bar?: ReactNode;
  children: ReactNode;
  /** Stays visible at the bottom, for the screen's main action. */
  footer?: ReactNode;
};

export function Screen({ kind = 'tab', title, subtitle, bar, children, footer }: Props) {
  const headerHeight = use(HeaderHeightContext) ?? 0;
  return (
    <SafeAreaView style={[styles.fill, bar ? styles.underBar : null]} edges={edges[kind]}>
      {bar ? <View style={styles.bar}>{bar}</View> : null}
      <KeyboardAvoidingView
        style={styles.fill}
        behavior="padding"
        keyboardVerticalOffset={kind === 'page' ? headerHeight : 0}
      >
        <ScrollView
          style={styles.fill}
          contentContainerStyle={[styles.content, kind === 'tab' && styles.aboveSos]}
          keyboardShouldPersistTaps="handled"
        >
          {title ? (
            <View style={styles.heading}>
              <AppText variant="title">{title}</AppText>
              {subtitle ? (
                <AppText variant="small" color="textMuted">
                  {subtitle}
                </AppText>
              ) : null}
            </View>
          ) : null}
          {children}
        </ScrollView>
        {footer ? <View style={styles.footer}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },
  underBar: { backgroundColor: colors.surface },
  bar: {
    minHeight: 54,
    paddingVertical: space.sm,
    justifyContent: 'center',
    paddingHorizontal: space.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  content: { padding: space.md, gap: 14 },
  /** The round SOS button reaches above the tab bar, so the end of a tab screen stays clear of it. */
  aboveSos: { paddingBottom: space.md + 48 },
  heading: { gap: 2 },
  footer: { padding: space.md, gap: space.sm },
});
