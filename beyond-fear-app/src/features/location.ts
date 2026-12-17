import * as Location from 'expo-location';
import { create } from 'zustand';

const WAIT_MS = 15_000;
/** When there is no fresh reading, one this old still helps someone find her. */
const OLD_READING_MS = 10 * 60_000;

/** `at` is when the phone measured it, not when it was sent. */
export type Reading = { lat: number; lng: number; accuracy: number | null; at: number };

/** Why there is no location: not allowed, switched off on the phone, or no signal. */
export type LocationProblem = 'denied' | 'off' | 'noSignal';

type State = { reading: Reading | null; problem: LocationProblem | null };

export const useLocation = create<State>(() => ({ reading: null, problem: null }));

let running: Promise<void> | null = null;

/** Measures where the phone is now. Never fails: it records the problem instead. */
export function refreshLocation({ ask = true } = {}) {
  running ??= measure(ask)
    .catch(() => useLocation.setState({ problem: 'noSignal' }))
    .finally(() => {
      running = null;
    });
  return running;
}

async function measure(ask: boolean) {
  let permission = await Location.getForegroundPermissionsAsync();
  if (!permission.granted && permission.canAskAgain && ask)
    permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted) return useLocation.setState({ problem: 'denied' });
  if (!(await Location.hasServicesEnabledAsync())) return useLocation.setState({ problem: 'off' });

  // The last known place is ready at once. The exact one can take many seconds.
  const last = usable(await Location.getLastKnownPositionAsync({ maxAge: OLD_READING_MS }));
  if (last) keep(last);
  const now = usable(
    await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), WAIT_MS)),
    ]),
  );
  if (now) keep(now);
  else if (!last) useLocation.setState({ problem: 'noSignal' });
}

/** An iPhone marks a place it isn't sure of at all with a negative accuracy. */
const usable = (found: Location.LocationObject | null) => (found && (found.coords.accuracy ?? 0) >= 0 ? found : null);

function keep({ coords, timestamp }: Location.LocationObject) {
  const { reading } = useLocation.getState();
  if (reading && reading.at > timestamp) return;
  useLocation.setState({
    reading: { lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy, at: timestamp },
    problem: null,
  });
}

/** The reading in the form the server expects, or null when there is none worth sending. */
export function locationToSend() {
  const { reading } = useLocation.getState();
  if (!reading) return null;
  return Date.now() - reading.at > OLD_READING_MS ? null : toSend(reading);
}

export const toSend = ({ lat, lng, accuracy, at }: Reading) => ({
  lat,
  lng,
  accuracy,
  ageSeconds: Math.max(0, Math.round((Date.now() - at) / 1000)),
});
