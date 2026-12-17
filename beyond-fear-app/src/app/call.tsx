import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Vibration, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import ringtone from '../../assets/ringtone.wav';
import { AppText } from '@/components/AppText';
import { Avatar } from '@/components/Avatar';
import { Icon, type IconName } from '@/components/Icon';
import { answerFakeCall, endFakeCall, useFakeCall } from '@/features/fake-call';
import { useSecondsFrom } from '@/lib/seconds';
import { colors, fonts, space } from '@/theme';

/** The fake call, ringing and then "answered". Nothing here says it is fake: someone may be watching. */
export default function CallScreen() {
  const { step, caller, answeredAt } = useFakeCall();
  const over = step === 'idle' || step === 'waiting';

  useEffect(() => {
    if (!over) return;
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, [over]);

  // Leaving this screen in any way, such as the Back button, hangs up.
  useEffect(() => endFakeCall, []);

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="light" />
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" aria-hidden>
        <Defs>
          <RadialGradient id="call" cx="50%" cy="6%" rx="54%" ry="85%">
            <Stop offset="0" stopColor={colors.callLight} />
            <Stop offset="1" stopColor={colors.callDark} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#call)" />
      </Svg>

      <View style={styles.person}>
        <Avatar name={caller} size={94} />
        <AppText color="onPrimary" style={styles.name} numberOfLines={2}>
          {caller}
        </AppText>
        {step === 'active' ? <CallLength since={answeredAt} /> : <AppText color="callText">Incoming call</AppText>}
      </View>

      {step === 'ringing' ? (
        <>
          <Ringer />
          <View style={styles.row}>
            <RoundButton label="Decline" icon="phone-off" color="hangUp" onPress={endFakeCall} />
            <RoundButton label="Answer" icon="phone" color="answer" onPress={answerFakeCall} />
          </View>
        </>
      ) : (
        <InCall />
      )}
    </SafeAreaView>
  );
}

/** Rings and vibrates for as long as it is on screen. */
function Ringer() {
  const player = useAudioPlayer(ringtone);
  useEffect(() => {
    // Follows the phone's silent switch, because a real call would. Pauses music from other apps.
    setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'doNotMix' })
      .catch(() => {})
      .then(() => {
        player.loop = true;
        player.play();
      })
      .catch(() => {});
    Vibration.vibrate([0, 900, 900], true);
    return () => Vibration.cancel();
  }, [player]);
  return null;
}

function CallLength({ since }: { since: number }) {
  const seconds = Math.floor(useSecondsFrom(since));
  const two = (value: number) => String(value).padStart(2, '0');
  return <AppText color="callText">{`${two(Math.floor(seconds / 60))}:${two(seconds % 60)}`}</AppText>;
}

function InCall() {
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(false);
  return (
    <>
      <View style={styles.row}>
        <RoundButton label="Mute" icon="mic-off" on={muted} onPress={() => setMuted(!muted)} />
        <RoundButton label="Speaker" icon="volume-2" on={speaker} onPress={() => setSpeaker(!speaker)} />
      </View>
      <View style={styles.row}>
        <RoundButton label="End call" icon="phone-off" color="hangUp" onPress={endFakeCall} />
      </View>
    </>
  );
}

type RoundButtonProps = {
  label: string;
  icon: IconName;
  color?: keyof typeof colors;
  /** For buttons that switch something on and off. */
  on?: boolean;
  onPress: () => void;
};

function RoundButton({ label, icon, color = 'callButton', on, onPress }: RoundButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={on === undefined ? undefined : { selected: on }}
      onPress={onPress}
      style={({ pressed }) => [styles.control, pressed && styles.pressed]}
    >
      <View style={[styles.circle, { backgroundColor: colors[on ? 'surface' : color] }]}>
        <Icon name={icon} size={24} color={on ? 'callDark' : 'onPrimary'} />
      </View>
      <AppText variant="button" color="onPrimary">
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: space.lg, gap: space.xl, backgroundColor: colors.callDark },
  person: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.xs },
  name: {
    marginTop: space.md,
    textAlign: 'center',
    fontFamily: fonts.displayBold,
    fontSize: 30,
    lineHeight: 40,
    letterSpacing: -0.9,
  },
  row: { flexDirection: 'row', justifyContent: 'center', gap: 64 },
  control: { minWidth: 80, alignItems: 'center', gap: space.sm },
  circle: { width: 66, height: 66, alignItems: 'center', justifyContent: 'center', borderRadius: 33 },
  pressed: { opacity: 0.7 },
});
