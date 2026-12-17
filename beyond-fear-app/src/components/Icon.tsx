import Feather from '@expo/vector-icons/Feather';
import type { ComponentProps } from 'react';
import { colors } from '@/theme';

export type IconName = ComponentProps<typeof Feather>['name'];

type Props = { name: IconName; size?: number; color?: keyof typeof colors };

/** Decoration next to words, so screen readers skip it. */
export function Icon({ name, size = 18, color = 'text' }: Props) {
  return <Feather name={name} size={size} color={colors[color]} accessible={false} />;
}
