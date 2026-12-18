import { Image, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import logo from '../../assets/logo.png';
import { colors, fonts, space } from '@/theme';
import { AppText } from './AppText';

const SHIELD = 'M12 2.5 19.500 5.300v6.200c0 5-3.300 8.200-7.500 10-4.200-1.800-7.500-5-7.500-10V5.300z';

export function ShieldIcon({ size = 18, color = 'primary' }: { size?: number; color?: keyof typeof colors }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d={`${SHIELD}M8.800 12l2.200 2.200 4.200-4.400`}
        stroke={colors[color]}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** onDark: white, for the purple picture above the sign-in forms. */
export function Logo({ onDark = false }: { onDark?: boolean }) {
  return (
    <View accessible accessibilityLabel="Beyond fear" style={styles.row}>
      <Image source={logo} style={styles.picture} />
      <AppText color={onDark ? 'onPrimary' : 'text'} style={styles.name}>
        Beyond{' '}
        <AppText color={onDark ? 'primaryLight' : 'primary'} style={styles.name}>
          fear
        </AppText>
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  picture: { width: 37, height: 40 },
  name: { fontFamily: fonts.displayBold, fontSize: 20, lineHeight: 26, letterSpacing: -0.9 },
});
