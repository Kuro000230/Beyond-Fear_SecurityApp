import { errorMessage } from '@/lib/api';
import { AppText } from './AppText';
import { Button } from './Button';
import { Card } from './Card';

type Props = { title: string; error: unknown; onRetry: () => void; retrying?: boolean };

export function LoadError({ title, error, onRetry, retrying }: Props) {
  return (
    <Card tone="danger" title={title}>
      <AppText variant="small">{errorMessage(error)}</AppText>
      <Button label="Try again" variant="secondary" onPress={onRetry} busy={retrying} />
    </Card>
  );
}
