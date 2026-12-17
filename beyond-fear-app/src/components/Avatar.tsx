import { StyleSheet, View } from 'react-native';
import { colors, fonts } from '@/theme';
import { AppText } from './AppText';

const looks = [
  { background: 'primarySoft', letters: 'primary' },
  { background: 'warmSoft', letters: 'warm' },
  { background: 'safeSoft', letters: 'safe' },
] as const;

/** A circle with the person's initials. The same name always gets the same colour. */
export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  const words = name.trim().split(/\s+/);
  const initials = [words[0] ?? '', words.length > 1 ? (words.at(-1) ?? '') : '']
    .map((word) => Array.from(word)[0] ?? '')
    .join('')
    .toUpperCase();
  const sum = Array.from(name).reduce((total, letter) => total + (letter.codePointAt(0) ?? 0), 0);
  const look = looks[sum % looks.length] ?? looks[0];
  return (
    <View
      style={[
        styles.circle,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: colors[look.background] },
      ]}
      aria-hidden
    >
      <AppText color={look.letters} style={[styles.letters, { fontSize: size / 3, lineHeight: size / 2 }]}>
        {initials}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center' },
  letters: { fontFamily: fonts.bold },
});
