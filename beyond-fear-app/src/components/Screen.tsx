import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, space } from '@/theme';
import { AppText } from './AppText';

type Props = {
  title?: string;
  children: ReactNode;
  /** Stays visible at the bottom, for the screen's main action. */
  footer?: ReactNode;
};

export function Screen({ title, children, footer }: Props) {
  return (
    <SafeAreaView style={styles.fill} edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView style={styles.fill} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {title ? <AppText variant="title">{title}</AppText> : null}
          {children}
        </ScrollView>
        {footer ? <View style={styles.footer}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },
  content: { padding: space.md, gap: space.md },
  footer: { padding: space.md, gap: space.sm },
});
