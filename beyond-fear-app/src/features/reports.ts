import { useMutation, useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import type { IconName } from '@/components/Icon';
import { api } from '@/lib/api';
import { queryClient } from '@/lib/query';

const REFRESH_MS = 30_000;

export const categories = [
  { key: 'POOR_LIGHTING', label: 'Poor lighting', icon: 'moon' },
  { key: 'HARASSMENT', label: 'Harassment', icon: 'user-x' },
  { key: 'SUSPICIOUS_ACTIVITY', label: 'Suspicious activity', icon: 'eye' },
  { key: 'UNSAFE_STREET', label: 'Unsafe street', icon: 'alert-octagon' },
] as const satisfies readonly { key: string; label: string; icon: IconName }[];

export type Category = (typeof categories)[number]['key'];

const reportShape = z.object({
  id: z.string(),
  category: z.enum(categories.map(({ key }) => key)),
  note: z.string().nullable(),
  lat: z.number(),
  lng: z.number(),
  createdAt: z.string(),
  mine: z.boolean(),
  /** This user has flagged it. */
  flagged: z.boolean(),
});
export type Report = z.infer<typeof reportShape>;

type Point = { lat: number; lng: number };

const queryKey = ['reports'];

/**
 * Reports within about 5 km. The server gets only a rough place, to about 1 km,
 * because looking at the map should not tell anyone exactly where she is.
 */
export function useReports(place: Point | null) {
  const lat = place?.lat.toFixed(2);
  const lng = place?.lng.toFixed(2);
  return useQuery({
    queryKey: [...queryKey, lat, lng],
    queryFn: () => api(`/reports?lat=${lat}&lng=${lng}`, z.object({ reports: z.array(reportShape) })),
    enabled: place !== null,
    refetchInterval: REFRESH_MS,
  });
}

/** Any change reloads the map, so it always shows what the server saved. */
const useReportChange = <Input>(change: (input: Input) => Promise<unknown>) =>
  useMutation({ mutationFn: change, onSettled: () => queryClient.invalidateQueries({ queryKey }) });

export const useAddReport = () =>
  useReportChange((report: Point & { id: string; category: Category; note: string | null }) =>
    api('/reports', reportShape, { method: 'POST', body: report }),
  );

export const useDeleteReport = (id: string) =>
  useReportChange<void>(() => api(`/reports/${id}`, z.unknown(), { method: 'DELETE' }));

export const useFlagReport = (id: string) =>
  useReportChange<void>(() => api(`/reports/${id}/flag`, z.unknown(), { method: 'POST' }));
