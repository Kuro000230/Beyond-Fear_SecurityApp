import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, usePathname } from 'expo-router';
import { useEffect } from 'react';
import { Vibration } from 'react-native';
import { z } from 'zod';
import { api } from '@/lib/api';
import { locationShape, useCurrentSos } from './sos';

const CHECK_EVERY_MS = 5000;
const BUZZ = [0, 600, 250, 600, 250, 600];

const alertShape = z.object({
  id: z.string(),
  active: z.boolean(),
  createdAt: z.string(),
  resolvedAt: z.string().nullable(),
  seenAt: z.string().nullable(),
  from: z.object({ name: z.string(), phone: z.string() }),
  location: locationShape.nullable(),
});

const queryKey = ['alerts'];

/** SOS alerts from people who trust this user. Checked again and again while the app is open. */
export const useAlerts = () =>
  useQuery({
    queryKey,
    queryFn: () => api('/shared/sos', z.object({ alerts: z.array(alertShape) })),
    refetchInterval: CHECK_EVERY_MS,
  });

export function useMarkSeen(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => api(`/sos/${id}/seen`, z.unknown(), { method: 'POST' }),
    onSettled: () => client.invalidateQueries({ queryKey }),
  });
}

const shown = new Set<string>();

/** Opens a new alert by itself and shakes the phone, unless this user is in an SOS of their own. */
export function useOpenNewAlerts() {
  const { data } = useAlerts();
  const { pending, active } = useCurrentSos();
  // Nothing may cover the countdown to their own SOS, or a fake call they are using to get away.
  const pathname = usePathname();
  const busy = pathname === '/sos' || pathname === '/call' || Boolean(pending ?? active);

  useEffect(() => {
    if (busy) return;
    const next = data?.alerts.find((alert) => alert.active && !alert.seenAt && !shown.has(alert.id));
    if (!next) return;
    shown.add(next.id);
    Vibration.vibrate(BUZZ);
    router.push({ pathname: '/alert/[id]', params: { id: next.id } });
  }, [data, busy]);
}
