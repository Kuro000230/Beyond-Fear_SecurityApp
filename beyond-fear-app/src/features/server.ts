import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { api } from '@/lib/api';

const health = z.object({ ok: z.literal(true) });

/** Whether this phone can reach the server and its database right now. */
export const useServerStatus = () =>
  useQuery({ queryKey: ['health'], queryFn: () => api('/health', health), refetchInterval: 10_000 });
