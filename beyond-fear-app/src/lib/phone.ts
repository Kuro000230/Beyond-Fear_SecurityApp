import { Alert, Linking } from 'react-native';

/** Opens the phone's own dialler or another app, and says so when that fails. */
async function open(url: string, failed: string) {
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert(failed);
  }
}

export const call = (phone: string) =>
  open(`tel:${phone}`, `This phone couldn't start the call. The number is ${phone}.`);

type Point = { lat: number; lng: number };

export const mapLink = ({ lat, lng }: Point) => `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

export const openMap = (point: Point) => open(mapLink(point), "This phone couldn't open the map.");
