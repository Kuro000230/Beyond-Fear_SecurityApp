import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Vibration, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Icon, type IconName } from '@/components/Icon';
import { LoadError } from '@/components/LoadError';
import { LocationSetup } from '@/components/LocationSetup';
import { Logo } from '@/components/Logo';
import { Screen } from '@/components/Screen';
import { SectionTitle } from '@/components/SectionTitle';
import { useAlerts } from '@/features/alerts';
import { DELAY_SECONDS, startFakeCall, useFakeCall } from '@/features/fake-call';
import { useJourney, useSharedJourneys } from '@/features/journey';
import { useServerStatus } from '@/features/server';
import { useUser } from '@/features/session';
import { useCurrentSos } from '@/features/sos';
import { clock } from '@/lib/time';
import { colors, fonts, radius } from '@/theme';

export default function Home() {
  const user = useUser();
  const server = useServerStatus();
  const { data: shared } = useAlerts();
  const now = useNow();
  const { pending, active } = useCurrentSos();
  const sosOn = Boolean(pending ?? active);
  const { data: mine } = useJourney();
  const { data: journeys } = useSharedJourneys();
  const journey = mine?.journey;
  const callWaiting = useFakeCall((state) => state.step === 'waiting');

  return (
    <Screen bar={<Logo />}>
      <View>
        <View style={styles.kicker}>
          <Icon name="map-pin" size={13} color="primary" />
          <AppText variant="tag" color="primary">
            SAFETY DASHBOARD
          </AppText>
        </View>
        <AppText variant="title">Hi, {user?.name}!</AppText>
        <AppText variant="small" color="textMuted">
          {"Your personal safety, and we're together"}
        </AppText>
      </View>

      {server.error ? (
        <LoadError title="Not connected" error={server.error} onRetry={server.refetch} retrying={server.isFetching} />
      ) : null}

      {shared?.alerts
        .filter((alert) => alert.active || recentlyEnded(alert.resolvedAt, now))
        .map((alert) => (
          <Panel
            key={alert.id}
            title={alert.active ? `${alert.from.name} needs help` : `${alert.from.name} says they are safe`}
            detail={alert.active ? `SOS sent at ${clock(alert.createdAt)}` : 'Their SOS has ended.'}
            tone={alert.active ? 'strong' : 'safe'}
            onPress={() => router.push({ pathname: '/alert/[id]', params: { id: alert.id } })}
          />
        ))}

      {journeys?.journeys.map(({ id, from, destination, location }) => (
        <Panel
          key={id}
          title={`${from.name} is sharing a journey`}
          detail={`To ${destination}. ${location ? `Last location at ${clock(location.at)}` : 'No location yet'}`}
          tone="journey"
          onPress={() => router.push({ pathname: '/shared-journey/[id]', params: { id } })}
        />
      ))}

      {sosOn ? (
        <Panel
          title="Your SOS is on"
          detail="See who was alerted, or end it."
          tone="strong"
          onPress={() => router.push('/sos-active')}
        />
      ) : null}
      {journey ? (
        <Panel
          title="Your journey is on"
          detail={`To ${journey.destination}. Keep the app open.`}
          tone="journey"
          onPress={() => router.push('/journey')}
        />
      ) : null}
      <LocationSetup />

      <SectionTitle>Quick actions</SectionTitle>
      <View style={styles.grid}>
        <QuickAction
          title="Trusted contacts"
          detail="Manage your circle"
          icon="users"
          color="safe"
          background="safeSoft"
          onPress={() => router.navigate('/contacts')}
        />
        <QuickAction
          title="Fake Call"
          detail={callWaiting ? 'Your call will ring soon' : 'Plan an incoming call'}
          icon="clock"
          color="warm"
          background="warmSoft"
          onPress={() => router.push('/fake-call')}
          shortcut={
            callWaiting
              ? undefined
              : {
                  label: `In ${DELAY_SECONDS} s`,
                  accessibilityLabel: `Start a fake call in ${DELAY_SECONDS} seconds`,
                  onPress: startQuickCall,
                }
          }
        />
        <QuickAction
          title="Live Location"
          detail={journey ? 'Sharing is on' : 'Share your journey'}
          icon="map-pin"
          color="primary"
          background="primarySoft"
          onPress={() => router.push('/journey')}
        />
        <QuickAction
          title="Emergency Call"
          detail="Find a hotline"
          icon="phone"
          color="danger"
          background="dangerSoft"
          onPress={() => router.push('/emergency-call')}
        />
      </View>
    </Screen>
  );
}

const tones = {
  /** Strong red means an SOS is on. */
  strong: { background: 'danger', text: 'onDanger', icon: 'alert-triangle', iconColor: 'dangerText' },
  safe: { background: 'safeSoft', text: 'safe', icon: 'check', iconColor: 'safe' },
  journey: { background: 'primaryTint', text: 'primary', icon: 'map-pin', iconColor: 'primary' },
} as const;

type PanelProps = { title: string; detail: string; tone: keyof typeof tones; onPress: () => void };

/** Your own SOS while it is on, and the alerts and journeys that are on right now. */
function Panel({ title, detail, tone, onPress }: PanelProps) {
  const { background, text: color, icon, iconColor } = tones[tone];
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.sos, { backgroundColor: colors[background] }, pressed && styles.sosPressed]}
    >
      <View style={styles.sosIcon}>
        <Icon name={icon} size={21} color={iconColor} />
      </View>
      <View style={styles.words}>
        <AppText variant="heading" color={color}>
          {title}
        </AppText>
        <AppText variant="small" color={color}>
          {detail}
        </AppText>
      </View>
      <Icon name="chevron-right" color={color} />
    </Pressable>
  );
}

/** A finished SOS from someone else stays on Home this long, then the green panel goes away. */
const ENDED_SHOWN_MS = 60_000;

const recentlyEnded = (resolvedAt: string | null, now: number) =>
  resolvedAt !== null && now - new Date(resolvedAt).getTime() < ENDED_SHOWN_MS;

/** The time now, updated every few seconds, so a panel can go away on its own. */
function useNow() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

type ActionProps = {
  title: string;
  detail: string;
  icon: IconName;
  color: keyof typeof colors;
  background: keyof typeof colors;
  onPress: () => void;
  /** A small button in the corner that does the action at once. */
  shortcut?: { label: string; accessibilityLabel: string; onPress: () => void };
};

function QuickAction({ title, detail, icon, color, background, onPress, shortcut }: ActionProps) {
  return (
    <View style={styles.tile}>
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [styles.action, pressed && styles.pressed]}
      >
        <View style={styles.actionTop}>
          <View style={[styles.actionIcon, { backgroundColor: colors[background] }]}>
            <Icon name={icon} size={17} color={color} />
          </View>
          {!shortcut ? <Icon name="arrow-up-right" size={15} color="textMuted" /> : null}
        </View>
        <AppText variant="label">{title}</AppText>
        <AppText variant="small" color="textMuted">
          {detail}
        </AppText>
      </Pressable>
      {shortcut ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={shortcut.accessibilityLabel}
          hitSlop={8}
          onPress={shortcut.onPress}
          style={({ pressed }) => [styles.shortcut, pressed && styles.sosPressed]}
        >
          <AppText color="onPrimary" style={styles.shortcutText}>
            {shortcut.label}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

/** One tap, without leaving Home. The short buzz confirms it without looking at the phone. */
function startQuickCall() {
  startFakeCall();
  Vibration.vibrate(40);
}

const styles = StyleSheet.create({
  kicker: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  words: { flex: 1 },
  sos: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: radius.lg,
  },
  sosPressed: { opacity: 0.8 },
  sosIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { flexGrow: 1, flexBasis: '45%' },
  shortcutText: { fontFamily: fonts.strong, fontSize: 12, lineHeight: 17 },
  shortcut: {
    position: 'absolute',
    top: 12,
    right: 12,
    height: 34,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  action: {
    flexGrow: 1,
    padding: 11,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },
  pressed: { backgroundColor: colors.primarySoft },
  actionTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 7 },
  actionIcon: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm },
});
