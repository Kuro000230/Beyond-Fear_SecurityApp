import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, radius, space } from '@/theme';
import { AppText } from './AppText';

const tones = {
  plain: { background: 'surface', border: 'border', title: 'text' },
  info: { background: 'primarySoft', border: 'primary', title: 'primary' },
  safe: { background: 'safeSoft', border: 'safe', title: 'safe' },
  danger: { background: 'dangerSoft', border: 'danger', title: 'danger' },
} as const;

type Props = { title?: string; tone?: keyof typeof tones; children?: ReactNode };

/** A box of related content. Plain text children are styled automatically. */
export function Card({ title, tone = 'plain', children }: Props) {
  const look = tones[tone];
  return (
    <View
      accessibilityLiveRegion={tone === 'danger' ? 'assertive' : undefined}
      style={[styles.card, { backgroundColor: colors[look.background], borderColor: colors[look.border] }]}
    >
      {title ? (
        <AppText variant="label" color={look.title}>
          {title}
        </AppText>
      ) : null}
      {typeof children === 'string' ? <AppText>{children}</AppText> : children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: space.md, gap: space.sm, borderWidth: 1, borderRadius: radius.lg },
});
