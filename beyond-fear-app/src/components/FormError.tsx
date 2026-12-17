import { errorMessage } from '@/lib/api';
import { Card } from './Card';

/** Why the last attempt failed. Shows nothing when there is no error. */
export function FormError({ error }: { error: unknown }) {
  if (!error) return null;
  return <Card tone="danger">{errorMessage(error)}</Card>;
}
