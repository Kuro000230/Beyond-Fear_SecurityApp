import { useMutation, useQuery } from '@tanstack/react-query';
import { randomUUID } from 'expo-crypto';
import * as SMS from 'expo-sms';
import { useEffect } from 'react';
import { Alert, Vibration } from 'react-native';
import { z } from 'zod';
import { create } from 'zustand';
import { ApiError, api } from '@/lib/api';
import { mapLink } from '@/lib/phone';
import { queryClient } from '@/lib/query';
import { clock } from '@/lib/time';
import { locationToSend, refreshLocation } from './location';
import { useSession } from './session';

const RETRY_MS = 3000;
const LOCATION_EVERY_MS = 20_000;
const WATCH_EVERY_MS = 5000;

export const locationShape = z.object({
  lat: z.number(),
  lng: z.number(),
  accuracy: z.number().nullable(),
  at: z.string(),
});

const sosShape = z.object({
  id: z.string(),
  active: z.boolean(),
  createdAt: z.string(),
  resolvedAt: z.string().nullable(),
  location: locationShape.nullable(),
  recipients: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      phone: z.string(),
      /** They got the alert in their app. */
      inApp: z.boolean(),
      smsOpenedAt: z.string().nullable(),
      seenAt: z.string().nullable(),
    }),
  ),
});
export type Sos = z.infer<typeof sosShape>;

const listShape = z.object({ alerts: z.array(sosShape) });
const queryKey = ['sos'];

/** This user's own alerts, newest first. Checks for "seen" while one is active. */
export const useMySos = () =>
  useQuery({
    queryKey,
    queryFn: () => api('/sos', listShape),
    refetchInterval: ({ state }) => (state.data?.alerts.some((sos) => sos.active) ? WATCH_EVERY_MS : false),
  });

async function save(sos: Sos) {
  // Stops an older answer, still on its way, from replacing this one.
  await queryClient.cancelQueries({ queryKey });
  const known = queryClient.getQueryData<z.infer<typeof listShape>>(queryKey);
  queryClient.setQueryData(queryKey, { alerts: [sos, ...(known?.alerts ?? []).filter(({ id }) => id !== sos.id)] });
  if (!known) void queryClient.invalidateQueries({ queryKey });
}

/**
 * An SOS the server has not confirmed yet. It stays here, and the phone keeps
 * trying, until the server answers. `stopping` means she pressed "I'm safe" first.
 */
type Pending = { id: string; stopping: boolean; error: unknown };

const usePending = create<{ pending: Pending | null }>(() => ({ pending: null }));
const change = (changes: Partial<Pending>) =>
  usePending.setState(({ pending }) => ({ pending: pending && { ...pending, ...changes } }));

// Never send one person's SOS from the next person's account.
useSession.subscribe(({ status }) => {
  if (status === 'signedOut') usePending.setState({ pending: null });
});

export function startSos() {
  if (usePending.getState().pending) return;
  const id = randomUUID();
  usePending.setState({ pending: { id, stopping: false, error: null } });
  Vibration.vibrate(400);
  void deliver(id);
}

async function deliver(id: string) {
  const current = () => {
    const { pending } = usePending.getState();
    return pending?.id === id ? pending : null;
  };
  for (let pending = current(); pending; pending = current()) {
    try {
      const sos = pending.stopping
        ? await api(`/sos/${id}/resolve`, sosShape, { method: 'POST' })
        : await api('/sos', sosShape, { method: 'POST', body: { id, location: locationToSend() } });
      const after = current();
      if (!after) return;
      await save(sos);
      // She pressed "I'm safe" while the alert was on its way, so tell the contacts that too.
      if (after.stopping && !pending.stopping) continue;
      usePending.setState({ pending: null });
    } catch (error) {
      // The alert never reached the server, so there is nobody to tell.
      if (pending.stopping && error instanceof ApiError && error.status === 404) {
        usePending.setState({ pending: null });
        return;
      }
      change({ error });
      await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
    }
  }
}

/** The SOS on this phone right now: one still being sent, one the server confirmed, or neither. */
export function useCurrentSos() {
  const pending = usePending((state) => state.pending);
  const { data, isPending } = useMySos();
  return { pending, active: data?.alerts.find((sos) => sos.active), loading: isPending };
}

/** "I'm safe". An SOS that is still being sent is stopped by the same loop that sends it. */
export const useStopSos = () =>
  useMutation({
    mutationFn: async (id: string | undefined) => {
      if (usePending.getState().pending) return change({ stopping: true, error: null });
      if (id) await save(await api(`/sos/${id}/resolve`, sosShape, { method: 'POST' }));
    },
  });

/** Keeps the contacts' view of her location fresh for as long as the SOS is on and the app is open. */
export function useSosLocation() {
  const { pending, active } = useCurrentSos();
  const on = Boolean(pending ?? active);
  const id = active?.id;

  useEffect(() => {
    if (!on) return;
    let stopped = false;
    const run = async () => {
      while (!stopped) {
        await refreshLocation();
        const location = locationToSend();
        if (stopped) return;
        if (id && location) {
          // If this one is lost, the next one follows soon.
          await api(`/sos/${id}/location`, sosShape, { method: 'POST', body: location }).then(save, () => {});
        }
        await new Promise((resolve) => setTimeout(resolve, LOCATION_EVERY_MS));
      }
    };
    void run();
    return () => {
      stopped = true;
    };
  }, [on, id]);
}

type Place = { lat: number; lng: number; at: string | number };

const smsText = (name: string, place: Place | null) =>
  `SOS from ${name}. I need help. ` +
  (place ? `My location at ${clock(place.at)}: ${mapLink(place)} ` : '') +
  'Please call me now.';

/** Opens the phone's SMS app with the message written. She still has to press send. */
export async function openSosSms(options: { name: string; phones: string[]; place: Place | null; sosId?: string }) {
  const { name, phones, place, sosId } = options;
  try {
    if (!(await SMS.isAvailableAsync())) {
      Alert.alert("This phone can't send an SMS", 'Call your contacts instead.');
      return;
    }
    const { result } = await SMS.sendSMSAsync(phones, smsText(name, place));
    if (sosId && result !== 'cancelled') {
      await api(`/sos/${sosId}/sms-opened`, sosShape, { method: 'POST' }).then(save, () => {});
    }
  } catch {
    Alert.alert("The SMS app didn't open", 'Call your contacts instead.');
  }
}
