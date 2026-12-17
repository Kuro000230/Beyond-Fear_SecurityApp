import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { api } from '@/lib/api';
import { Card } from './Card';
import { LoadError } from './LoadError';
import { Loading } from './Loading';

const health = z.object({ ok: z.literal(true) });

/** Shows whether this phone can reach the server and its database. */
export function ServerStatus() {
  const { isPending, error, refetch, isFetching } = useQuery({
    queryKey: ['health'],
    queryFn: () => api('/health', health),
    refetchInterval: 10_000,
  });

  if (isPending) return <Loading label="Connecting to the server…" />;
  if (error) return <LoadError title="Not connected" error={error} onRetry={refetch} retrying={isFetching} />;
  return (
    <Card tone="safe" title="Connected">
      This phone can reach the server and its database.
    </Card>
  );
}
