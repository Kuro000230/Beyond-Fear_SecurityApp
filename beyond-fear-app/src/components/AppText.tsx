import { Text, type TextProps } from 'react-native';
import { colors, text } from '@/theme';

type Props = TextProps & {
  variant?: keyof typeof text;
  color?: keyof typeof colors;
};

export function AppText({ variant = 'body', color = 'text', style, ...props }: Props) {
  const isHeading = variant === 'title' || variant === 'heading';
  return (
    <Text
      accessibilityRole={isHeading ? 'header' : undefined}
      style={[text[variant], { color: colors[color] }, style]}
      {...props}
    />
  );
}
