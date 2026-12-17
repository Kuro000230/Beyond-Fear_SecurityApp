import { router } from 'expo-router';
import { Pressable, StyleSheet, Vibration, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { AppText } from '@/components/AppText';
import { Icon, type IconName } from '@/components/Icon';
import { LoadError } from '@/components/LoadError';
import { LocationSetup } from '@/components/LocationSetup';
import { Logo } from '@/components/Logo';
import { Screen } from '@/components/Screen';
import { useAlerts } from '@/features/alerts';
import { useContacts } from '@/features/contacts';
import { startFakeCall, useFakeCall } from '@/features/fake-call';
import { useJourney, useSharedJourneys } from '@/features/journey';
import { useServerStatus } from '@/features/server';
import { useUser } from '@/features/session';
import { useCurrentSos } from '@/features/sos';
import { clock } from '@/lib/time';
import { colors, fonts, radius, space } from '@/theme';

export default function Home() {
  const user = useUser();
  const server = useServerStatus();
  const { data } = useContacts();
  const { data: shared } = useAlerts();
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
          Your safety companion is here.
        </AppText>
      </View>

      {server.error ? (
        <LoadError title="Not connected" error={server.error} onRetry={server.refetch} retrying={server.isFetching} />
      ) : null}

      {shared?.alerts.map((alert) => (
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

      <View style={styles.glance}>
        <View style={styles.glanceWords}>
          <View style={styles.status} accessibilityLiveRegion="polite">
            <View style={[styles.dot, { backgroundColor: colors[statusColor(server)] }]} />
            <AppText color={statusColor(server)} style={styles.statusText}>
              {server.error ? 'Not connected' : server.isPending ? 'Connecting…' : 'Connected'}
            </AppText>
          </View>
          <AppText variant="heading">Safety at a glance</AppText>
          <AppText variant="small" color="textMuted">
            {data ? contactSummary(data.contacts) : 'Your trusted contacts will show here.'}
          </AppText>
        </View>
        <ShieldPicture />
      </View>

      <Panel
        title={sosOn ? 'Your SOS is on' : 'Emergency SOS'}
        detail={sosOn ? 'See who was alerted, or end it.' : 'Alert your trusted contacts.'}
        tone={sosOn ? 'strong' : 'sos'}
        onPress={() => router.push(sosOn ? '/sos-active' : '/sos')}
      />
      {journey ? (
        <Panel
          title="Your journey is on"
          detail={`To ${journey.destination}. Keep the app open.`}
          tone="journey"
          onPress={() => router.push('/journey')}
        />
      ) : null}
      <LocationSetup />

      <View style={styles.quick}>
        <AppText variant="heading">Quick actions</AppText>
        <AppText variant="tag" color="primary">
          SAFETY TOOLKIT
        </AppText>
      </View>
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
              : { label: 'In 30 s', accessibilityLabel: 'Start a fake call in 30 seconds', onPress: startQuickCall }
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
  sos: { background: 'dangerSoft', text: 'dangerText', icon: 'alert-triangle', iconColor: 'dangerText' },
  /** Strong red means an SOS is on. */
  strong: { background: 'danger', text: 'onDanger', icon: 'alert-triangle', iconColor: 'dangerText' },
  safe: { background: 'safeSoft', text: 'safe', icon: 'check', iconColor: 'safe' },
  journey: { background: 'primarySoft', text: 'primary', icon: 'map-pin', iconColor: 'primary' },
} as const;

type PanelProps = { title: string; detail: string; tone: keyof typeof tones; onPress: () => void };

/** The SOS button, and the alerts and journeys that are on right now. */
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

const statusColor = ({ error, isPending }: { error: unknown; isPending: boolean }) =>
  error ? 'dangerText' : isPending ? 'textMuted' : 'safe';

function contactSummary(contacts: { linked: boolean }[]) {
  if (contacts.length === 0) return 'Add your first trusted contact.';
  const linked = contacts.filter((contact) => contact.linked).length;
  return `${linked} of ${contacts.length} trusted ${contacts.length === 1 ? 'contact' : 'contacts'} connected in the app`;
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
          <AppText color="onPrimary" style={styles.statusText}>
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

function ShieldPicture() {
  return (
    <Svg width={104} height={104} viewBox="0 0 112 112" fill="none" aria-hidden>
      <Defs>
        <LinearGradient id="shield" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#9A78E6" />
          <Stop offset="1" stopColor={colors.primary} />
        </LinearGradient>
      </Defs>
      <Circle cx="56" cy="56" r="56" fill="#E1D3FA" />
      <Circle cx="56" cy="56" r="43" stroke="#C9B4F2" />
      <Circle cx="56" cy="56" r="35" stroke="#C9B4F2" />
      <Path d="M56 31l20 7v17c0 13-9 20-20 25-11-5-20-12-20-25V38z" fill="url(#shield)" />
      <Path d="M49 56l5 5 9-11" stroke="#FFFFFF" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M25 28v10M20 33h10M91 58v8M87 62h8" stroke="#8E6BD6" strokeWidth={1.4} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  kicker: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  words: { flex: 1 },
  glance: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingLeft: 14,
    paddingRight: space.sm,
    borderRadius: radius.lg,
    backgroundColor: colors.primarySoft,
  },
  glanceWords: { flex: 1, gap: 2, paddingVertical: 14 },
  status: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
    paddingHorizontal: 9,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
  },
  statusText: { fontFamily: fonts.strong, fontSize: 12, lineHeight: 17 },
  dot: { width: 6, height: 6, borderRadius: 3 },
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
  quick: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { flexGrow: 1, flexBasis: '45%' },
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
