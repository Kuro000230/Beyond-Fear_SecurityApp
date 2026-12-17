type Point = { lat: number; lng: number };

const EARTH_METRES = 6_371_000;
const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** Metres between two places, in a straight line. */
export function metresBetween(a: Point, b: Point) {
  const half = (from: number, to: number) => Math.sin(radians(to - from) / 2) ** 2;
  const h = half(a.lat, b.lat) + Math.cos(radians(a.lat)) * Math.cos(radians(b.lat)) * half(a.lng, b.lng);
  return 2 * EARTH_METRES * Math.asin(Math.sqrt(h));
}

/** Such as "300 m away". Rounded, because a phone's own place is only roughly right. */
export function away(metres: number) {
  if (metres < 50) return 'very close';
  if (metres < 1000) return `${Math.round(metres / 50) * 50} m away`;
  return `${(metres / 1000).toFixed(1)} km away`;
}
