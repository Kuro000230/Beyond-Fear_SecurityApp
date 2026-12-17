import { Linking } from 'react-native';
import { refreshLocation, useLocation } from '@/features/location';
import { AppText } from './AppText';
import { Button } from './Button';
import { Card } from './Card';

/**
 * Why the phone's location is missing, and what to do about it. Shows nothing when all is well.
 * `sharing` is for an SOS or a journey, where it also says what this means for her contacts.
 */
export function LocationProblem({ sharing = false }: { sharing?: boolean }) {
  const problem = useLocation((state) => state.problem);
  if (!problem) return null;
  const { title, help, whileSharing } = problemText[problem];
  return (
    <Card tone="danger" title={title}>
      <AppText variant="small">{sharing ? `${whileSharing} ${help}` : help}</AppText>
      {problem === 'denied' ? (
        <Button label="Open settings" variant="secondary" onPress={() => Linking.openSettings()} />
      ) : (
        <Button label="Try again" variant="secondary" onPress={() => refreshLocation()} />
      )}
    </Card>
  );
}

const problemText = {
  denied: {
    title: 'The app can’t use your location',
    whileSharing: 'Your contacts don’t get new locations.',
    help: 'Allow location for this app in your phone’s settings.',
  },
  off: {
    title: 'Location is switched off',
    whileSharing: 'Your contacts don’t get new locations.',
    help: 'Switch on location on your phone, then try again.',
  },
  noSignal: {
    title: 'Your location can’t be found right now',
    whileSharing: 'Tell your contacts where you are. The app keeps trying.',
    help: 'This can happen inside buildings.',
  },
} as const;
