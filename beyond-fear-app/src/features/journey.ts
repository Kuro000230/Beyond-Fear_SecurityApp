import { useMutation, useQuery } from '@tanstack/react-query';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import * as SecureStore from 'expo-secure-store';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { z } from 'zod';
import { create } from 'zustand';
import { ApiError, api } from '@/lib/api';
import { queryClient } from '@/lib/query';
import { locationToSend, refreshLocation, toSend, useLocation, type Reading } from './location';
import { useSession } from './session';
import { locationShape } from './sos';

const SEND_EVERY_MS = 30_000;
const WATCH_EVERY_MS = 10_000;
const RETRY_MS = 3000;
/** Places kept while there is no connection. At one every 30 seconds, 50 minutes. */
const MAX_WAITING = 100;
const STORE_KEY = 'journey';

const journeyShape = z.object({
  id: z.string(),
  destination: z.string(),
  startedAt: z.string(),
  endedAt: z.string().nullable(),
  location: locationShape.nullable(),
  contacts: z.array(z.object({ id: z.string(), name: z.string() })),
});
export type Journey = z.infer<typeof journeyShape>;

const currentShape = z.object({ journey: journeyShape.nullable() });
const queryKey = ['journey'];

/** This user's journey that is on now, if any. */
export const useJourney = () =>
  useQuery({
    queryKey,
    queryFn: () => api('/journeys/current', currentShape),
    // Without an answer yet, a journey that is still on must carry on by itself once there is internet.
    // While one is on, it can also be stopped from another phone.
    refetchInterval: ({ state: { data } }) => (!data ? WATCH_EVERY_MS : data.journey ? SEND_EVERY_MS : false),
  });

async function save(journey: Journey | null) {
  // Stops an older answer, still on its way, from replacing this one.
  await queryClient.cancelQueries({ queryKey });
  queryClient.setQueryData(queryKey, { journey });
}

/**
 * The journey this phone shares. Kept on the phone, so a second phone with the same
 * account never sends its own place, and a stop is never forgotten.
 */
const mineShape = z.object({ id: z.string(), stopping: z.boolean() });
type Mine = z.infer<typeof mineShape>;

type Sharing = {
  mine: Mine | null;
  /** Places still on the phone because they could not be sent. */
  waiting: number;
  stopError: unknown;
  justEnded: boolean;
};

const idle: Sharing = { mine: null, waiting: 0, stopError: null, justEnded: false };
export const useSharing = create<Sharing>(() => idle);

async function setMine(mine: Mine | null) {
  useSharing.setState({ ...idle, mine });
  await (
    mine ? SecureStore.setItemAsync(STORE_KEY, JSON.stringify(mine)) : SecureStore.deleteItemAsync(STORE_KEY)
  ).catch(() => {});
}

export async function restoreJourney() {
  try {
    const saved = mineShape.parse(JSON.parse((await SecureStore.getItemAsync(STORE_KEY)) ?? 'null'));
    if (useSession.getState().status === 'signedIn') useSharing.setState({ mine: saved });
  } catch {
    // This phone was not sharing a journey.
  }
}

useSession.subscribe(({ status }) => {
  if (status === 'signedOut') void setMine(null);
});

export const shareFromThisPhone = (id: string) => setMine({ id, stopping: false });

export const useStartJourney = () =>
  useMutation({
    mutationFn: async (input: { id: string; destination: string; contactIds: string[] }) => {
      // Before the request, so the sharing still works when only the answer gets lost.
      await shareFromThisPhone(input.id);
      await save(
        await api('/journeys', journeyShape, { method: 'POST', body: { ...input, location: locationToSend() } }),
      );
    },
    onError: () => queryClient.invalidateQueries({ queryKey }),
  });

async function ended() {
  await save(null);
  await setMine(null);
  useSharing.setState({ justEnded: true });
}

let ending: string | null = null;

const isGone = (error: unknown) => error instanceof ApiError && error.status === 404;

/** The phone stops sending at once. Then it keeps trying until the server has ended the journey too. */
export async function stopJourney(id: string) {
  if (ending === id) return;
  ending = id;
  await keepStopping(id).finally(() => {
    ending = null;
  });
}

async function keepStopping(id: string) {
  await setMine({ id, stopping: true });
  const wanted = () => {
    const { mine } = useSharing.getState();
    return mine?.id === id && mine.stopping;
  };
  while (wanted()) {
    try {
      await api(`/journeys/${id}/stop`, journeyShape, { method: 'POST' });
      if (wanted()) await ended();
    } catch (error) {
      if (!wanted()) return;
      if (isGone(error)) return ended();
      useSharing.setState({ stopError: error });
      await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
    }
  }
}

/** Sends where she is every 30 seconds, on every screen, for as long as the app is open. */
export function useJourneyLocation() {
  const { data } = useJourney();
  const mine = useSharing((state) => state.mine);
  const id = data?.journey?.id;
  const on = id !== undefined && mine?.id === id && !mine.stopping;
  const unfinished = mine?.stopping ? mine.id : null;

  // The app was closed before the server heard that the journey had ended.
  useEffect(() => {
    if (unfinished) void stopJourney(unfinished);
  }, [unfinished]);

  useEffect(() => {
    if (!id || !on) return;
    let stopped = false;
    let wake = () => {};
    const waiting: Reading[] = [];
    let newest = 0;

    const send = async () => {
      await refreshLocation({ ask: false });
      const { reading } = useLocation.getState();
      if (reading && reading.at > newest && locationToSend()) {
        newest = reading.at;
        waiting.push(reading);
        if (waiting.length > MAX_WAITING) waiting.shift();
      }
      if (stopped || waiting.length === 0) return;
      const batch = [...waiting];
      try {
        const journey = await api(`/journeys/${id}/locations`, journeyShape, {
          method: 'POST',
          body: { points: batch.map(toSend) },
        });
        if (stopped) return;
        waiting.splice(0, batch.length);
        await (journey.endedAt ? ended() : save(journey));
      } catch (error) {
        if (stopped) return;
        if (isGone(error)) return ended();
      }
      useSharing.setState({ waiting: waiting.length });
    };

    const run = async () => {
      while (!stopped) {
        const startedAt = Date.now();
        await send();
        if (stopped) return;
        await new Promise<void>((resolve) => {
          const timer = setTimeout(resolve, Math.max(0, SEND_EVERY_MS - (Date.now() - startedAt)));
          wake = () => {
            clearTimeout(timer);
            resolve();
          };
        });
      }
    };
    void run();
    activateKeepAwakeAsync(STORE_KEY).catch(() => {});
    // The phone pauses the app in the background, so send a new place as soon as she is back.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') wake();
    });
    return () => {
      stopped = true;
      wake();
      subscription.remove();
      deactivateKeepAwake(STORE_KEY).catch(() => {});
    };
  }, [id, on]);
}

const sharedShape = z.object({
  id: z.string(),
  destination: z.string(),
  startedAt: z.string(),
  from: z.object({ name: z.string(), phone: z.string() }),
  location: locationShape.nullable(),
});
const sharedDetailShape = sharedShape.extend({ path: z.array(z.object({ lat: z.number(), lng: z.number() })) });

/** Journeys that other people share with this user right now. */
export const useSharedJourneys = () =>
  useQuery({
    queryKey: ['shared-journeys'],
    queryFn: () => api('/shared/journeys', z.object({ journeys: z.array(sharedShape) })),
    refetchInterval: WATCH_EVERY_MS,
  });

/** `over` is true once the journey ended, or is no longer shared with this user. */
export function useSharedJourney(id: string) {
  const query = useQuery({
    queryKey: ['shared-journeys', id],
    queryFn: () => api(`/shared/journeys/${encodeURIComponent(id)}`, sharedDetailShape),
    refetchInterval: ({ state }) => (isGone(state.error) ? false : WATCH_EVERY_MS),
  });
  return { ...query, over: isGone(query.error) };
}
