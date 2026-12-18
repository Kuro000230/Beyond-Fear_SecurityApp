import { useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, { Circle, Marker, Polyline } from 'react-native-maps';
import { colors, radius } from '@/theme';
import { Button } from './Button';

type Point = { lat: number; lng: number };
type Props = { place: Point & { accuracy: number | null }; path?: Point[]; label: string };

export const toCoordinate = ({ lat, lng }: Point) => ({ latitude: lat, longitude: lng });

/** Normally about 600 metres across, so streets are easy to recognise. */
export const around = (place: Point, degrees = 0.006) => ({
  ...toCoordinate(place),
  latitudeDelta: degrees,
  longitudeDelta: degrees,
});

/** Follows the person until someone moves the map by hand. */
export function LiveMap({ place, path = [], label }: Props) {
  const { lat, lng, accuracy } = place;
  const map = useRef<MapView>(null);
  const [following, setFollowing] = useState(true);

  useEffect(() => {
    if (following) map.current?.animateToRegion(around({ lat, lng }));
  }, [following, lat, lng]);

  return (
    <>
      <MapBox>
        <MapView
          ref={map}
          style={StyleSheet.absoluteFill}
          initialRegion={around(place)}
          onPanDrag={() => setFollowing(false)}
          toolbarEnabled={false}
        >
          {accuracy === null ? null : (
            <Circle
              center={toCoordinate(place)}
              radius={accuracy}
              strokeColor={colors.primary}
              fillColor="rgba(98, 59, 187, 0.15)"
            />
          )}
          {path.length > 1 ? (
            <Polyline coordinates={path.map(toCoordinate)} strokeColor={colors.primary} strokeWidth={4} />
          ) : null}
          <Marker coordinate={toCoordinate(place)} title={label} pinColor={colors.primary} />
        </MapView>
      </MapBox>
      {following ? null : (
        <Button label="Follow on the map again" icon="map-pin" variant="secondary" onPress={() => setFollowing(true)} />
      )}
    </>
  );
}

/** The frame of the map, also used while there is nothing to show on it. */
export function MapBox({ children }: { children: ReactNode }) {
  return <View style={styles.box}>{children}</View>;
}

const styles = StyleSheet.create({
  box: {
    height: 248,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    overflow: 'hidden',
    padding: 24,
    borderWidth: 1,
    borderColor: colors.primaryTint,
    borderRadius: radius.lg,
    backgroundColor: colors.primaryTint,
  },
});
