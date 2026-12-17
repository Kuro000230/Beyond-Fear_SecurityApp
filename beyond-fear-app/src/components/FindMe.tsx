import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { refreshLocation, useLocation } from '@/features/location';
import { AppText } from './AppText';
import { Button } from './Button';
import { MapBox } from './LiveMap';
import { LocationProblem } from './LocationProblem';

/** Shows where she is as soon as location is allowed, and never asks before she taps. */
export function useFindMe() {
  const { reading, problem } = useLocation();
  const [finding, setFinding] = useState(false);
  const [asked, setAsked] = useState(false);

  useFocusEffect(useCallback(() => void refreshLocation({ ask: false }), []));

  const find = async () => {
    setFinding(true);
    await refreshLocation();
    setFinding(false);
    setAsked(true);
  };
  return { reading, problem, finding, asked, find };
}

/** In place of a map, while the phone's location isn't known. */
export function FindMe({ finder }: { finder: ReturnType<typeof useFindMe> }) {
  const { reading, problem, finding, asked, find } = finder;
  return (
    <>
      {reading ? null : (
        <MapBox>
          <AppText variant="small" color="textMuted">
            {problem === 'denied' ? 'Location is off until you give permission.' : 'Your location shows here.'}
          </AppText>
          <Button label="Use my location" icon="map-pin" busy={finding} onPress={() => void find()} />
        </MapBox>
      )}
      {asked || problem !== 'denied' ? <LocationProblem /> : null}
    </>
  );
}
