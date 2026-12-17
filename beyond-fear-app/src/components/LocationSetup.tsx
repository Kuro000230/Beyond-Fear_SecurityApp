import { useForegroundPermissions } from 'expo-location';
import { useEffect } from 'react';
import { AppState, Linking } from 'react-native';
import { AppText } from './AppText';
import { Button } from './Button';
import { Card } from './Card';

/** Asks for location before an emergency, so the question never gets in the way of an SOS. */
export function LocationSetup() {
  const [permission, request, check] = useForegroundPermissions();

  // They may come back from the phone's settings with a different answer.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void check();
    });
    return () => subscription.remove();
  }, [check]);

  if (!permission || permission.granted) return null;
  return (
    <Card title="Get ready for an SOS">
      <AppText variant="small" color="textMuted">
        Allow location now, so your contacts can see where you are in an emergency. It is shared only while an SOS or a
        journey is on.
      </AppText>
      {permission.canAskAgain ? (
        <Button label="Allow location" variant="secondary" onPress={() => void request()} />
      ) : (
        <Button label="Open settings" variant="secondary" onPress={() => Linking.openSettings()} />
      )}
    </Card>
  );
}
