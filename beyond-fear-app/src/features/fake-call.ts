import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { AppState, LogBox } from 'react-native';
import { create } from 'zustand';
import { useSession } from './session';

export const DELAY_SECONDS = 30;
/** A call nobody answers stops by itself, like a real one. */
const RING_MS = 40_000;
const NOTIFICATION = 'fake-call';
const CHANNEL = 'calls';

// Expo Go warns about remote push, which this app doesn't use. Local notifications do work there.
LogBox.ignoreLogs(['`expo-notifications` functionality is not fully supported in Expo Go']);

/**
 * waiting: the countdown runs. ringing: the call screen rings. active: "answered".
 * None of this dials a number or uses the internet.
 */
type Call = { step: 'idle' | 'waiting' | 'ringing' | 'active'; ringsAt: number; answeredAt: number };

type State = Call & { caller: string };

const idle: Call = { step: 'idle', ringsAt: 0, answeredAt: 0 };

export const useFakeCall = create<State>(() => ({ ...idle, caller: 'Mom' }));

export const setCaller = (caller: string) => useFakeCall.setState({ caller });

let timer: ReturnType<typeof setTimeout> | undefined;

export function startFakeCall() {
  const { step, caller } = useFakeCall.getState();
  if (step !== 'idle') return;
  const name = caller.trim() || 'Mom';
  useFakeCall.setState({ ...idle, step: 'waiting', caller: name, ringsAt: Date.now() + DELAY_SECONDS * 1000 });
  timer = setTimeout(ringIfDue, DELAY_SECONDS * 1000);
  activateKeepAwakeAsync(NOTIFICATION).catch(() => {});
  void schedule(name);
}

/** Cancels the countdown, declines, or hangs up. */
export function endFakeCall() {
  clearTimeout(timer);
  useFakeCall.setState(idle);
  deactivateKeepAwake(NOTIFICATION).catch(() => {});
  void removeNotification();
}

export function answerFakeCall() {
  clearTimeout(timer);
  useFakeCall.setState({ step: 'active', answeredAt: Date.now() });
}

function ring(ringsAt: number) {
  useFakeCall.setState({ step: 'ringing', ringsAt });
  clearTimeout(timer);
  timer = setTimeout(endFakeCall, RING_MS);
  void removeNotification();
}

/** Rings on time, or when the user comes back to the app soon after. The phone can pause the timer in between. */
function ringIfDue() {
  const { step, ringsAt } = useFakeCall.getState();
  // In the background the notification does the job instead. Timers can fire slightly early, so allow half a second.
  if (step !== 'waiting' || Date.now() < ringsAt - 500 || AppState.currentState !== 'active') return;
  if (Date.now() > ringsAt + RING_MS) endFakeCall();
  else ring(Date.now());
}

const prepareChannel = () =>
  Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Calls',
    // The check can't read how this package is built, but the value exists.
    // eslint-disable-next-line import/namespace
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 900, 600, 900, 600, 900],
  });

/** Android shows its question only after a channel exists. */
export async function allowNotifications() {
  await prepareChannel();
  return Notifications.requestPermissionsAsync();
}

/** For when the app is not on screen. While it is, the app rings by itself and hides this. */
async function schedule(caller: string) {
  try {
    if (!(await Notifications.getPermissionsAsync()).granted) return;
    await prepareChannel();
    // Cancelled while the phone was getting ready.
    if (useFakeCall.getState().step !== 'waiting') return;
    await Notifications.scheduleNotificationAsync({
      identifier: NOTIFICATION,
      content: { title: caller, body: 'Incoming call', sound: true, data: { caller } },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: DELAY_SECONDS,
        channelId: CHANNEL,
      },
    });
    if (useFakeCall.getState().step !== 'waiting') await removeNotification();
  } catch (error) {
    console.warn('Could not schedule the call notification', error);
  }
}

async function removeNotification() {
  await Notifications.cancelScheduledNotificationAsync(NOTIFICATION).catch(() => {});
  await Notifications.dismissNotificationAsync(NOTIFICATION).catch(() => {});
}

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: false,
    shouldShowList: false,
  }),
});

useSession.subscribe(({ status }) => {
  if (status === 'signedOut' && useFakeCall.getState().step !== 'idle') endFakeCall();
});

/** Opens the call screen when it is time, from any screen or from the notification. */
export function useRingFakeCall() {
  const step = useFakeCall((state) => state.step);
  const tapped = Notifications.useLastNotificationResponse();

  useEffect(() => {
    const subscription = AppState.addEventListener('change', ringIfDue);
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (tapped?.notification.request.identifier !== NOTIFICATION) return;
    Notifications.clearLastNotificationResponse();
    const { step: now } = useFakeCall.getState();
    if (now === 'ringing' || now === 'active') return;
    const caller = tapped.notification.request.content.data?.caller;
    if (typeof caller === 'string') setCaller(caller);
    ring(Date.now());
  }, [tapped]);

  useEffect(() => {
    if (step === 'ringing') router.push('/call');
  }, [step]);
}
