import { router, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Ellipse, G, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { colors, fonts, radius, space, tapHeight } from '@/theme';
import { AppText } from './AppText';
import { Logo } from './Logo';

type Props = {
  title: string;
  subtitle: string;
  children: ReactNode;
  other: { question: string; label: string; href: Href };
};

/** The frame around Create account and Sign in. */
export function AuthScreen({ title, subtitle, children, other }: Props) {
  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView style={styles.fill} behavior="padding">
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.card}>
            <View style={styles.hero}>
              <HeroPicture />
              <Logo onDark />
              <View>
                <AppText variant="tag" color="primaryLight">
                  PERSONAL SAFETY, TOGETHER
                </AppText>
                <AppText color="onPrimary" style={styles.slogan}>
                  Feel safer. Go further.
                </AppText>
              </View>
            </View>

            <View style={styles.form}>
              <View style={styles.heading}>
                <AppText variant="tag" color="primary" style={styles.tag}>
                  YOUR SAFETY SPACE
                </AppText>
                <AppText variant="title">{title}</AppText>
                <AppText variant="small" color="textMuted">
                  {subtitle}
                </AppText>
              </View>
              {children}
              <View style={styles.other}>
                <AppText variant="small" color="textMuted">
                  {other.question}
                </AppText>
                <Pressable
                  accessibilityRole="link"
                  onPress={() => router.replace(other.href)}
                  style={({ pressed }) => [styles.link, pressed && styles.pressed]}
                >
                  <AppText variant="button" color="primary" style={styles.linkText}>
                    {other.label}
                  </AppText>
                </Pressable>
              </View>
              <AppText variant="small" color="textMuted" style={styles.warning}>
                This app does not contact emergency services. In danger, call your local emergency number.
              </AppText>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** The shield stays on the right, so it never runs through the words, also on a small phone. */
function HeroPicture() {
  return (
    <Svg
      style={StyleSheet.absoluteFill}
      width="100%"
      height="100%"
      viewBox="0 0 358 150"
      preserveAspectRatio="xMaxYMid slice"
      fill="none"
      aria-hidden
    >
      <Defs>
        <RadialGradient id="glow" cx="308" cy="66" r="172" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={colors.heroLight} />
          <Stop offset="1" stopColor={colors.heroDark} />
        </RadialGradient>
      </Defs>
      <Rect x="-200" y="-100" width="758" height="350" fill="url(#glow)" />
      <G transform="translate(308 66) scale(0.75) translate(-179 -62)">
        <G stroke={colors.primaryLight} strokeOpacity={0.2}>
          <Circle cx="179" cy="62" r="66" />
          <Circle cx="179" cy="62" r="95" />
          <Circle cx="179" cy="62" r="130" />
          <Ellipse cx="179" cy="75" rx="158" ry="48" transform="rotate(-24 179 75)" />
        </G>
        <Path
          d="M179 18l37 13v34c0 24-16 37-37 45-21-8-37-21-37-45V31z"
          fill="#8A66CF"
          fillOpacity={0.38}
          stroke="#B59BE8"
          strokeWidth={1.5}
        />
        <Path d="M164 61l12 11 19-22" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      </G>
      <Circle cx="265" cy="20" r="3.5" fill={colors.primaryLight} />
      <Path d="M338 114v12M332 120h12" stroke={colors.primaryLight} strokeOpacity={0.65} strokeWidth={1.5} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  screen: { flex: 1, backgroundColor: colors.primarySoft },
  content: { flexGrow: 1, justifyContent: 'center', padding: space.md },
  card: { overflow: 'hidden', borderRadius: radius.xl, backgroundColor: colors.surface },
  hero: { minHeight: 150, gap: space.md, overflow: 'hidden', padding: 22, backgroundColor: colors.heroDark },
  slogan: { fontFamily: fonts.displayBold, fontSize: 22, lineHeight: 30, letterSpacing: -0.9 },
  form: { gap: 14, padding: 22 },
  heading: { gap: 6, marginBottom: 4 },
  tag: {
    alignSelf: 'flex-start',
    overflow: 'hidden',
    marginBottom: 6,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radius.lg,
    backgroundColor: colors.primarySoft,
  },
  other: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.sm },
  link: { minHeight: tapHeight, justifyContent: 'center' },
  pressed: { opacity: 0.7 },
  linkText: { textDecorationLine: 'underline' },
  warning: { paddingTop: 14, borderTopWidth: 1, borderTopColor: colors.border },
});
