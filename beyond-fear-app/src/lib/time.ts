/** Such as "20 seconds ago". */
export function ago(seconds: number) {
  if (seconds < 10) return 'just now';
  if (seconds < 60) return `${Math.floor(seconds / 10) * 10} seconds ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'} ago`;
  const hours = Math.floor(minutes / 60);
  return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;
}

const parse = (value: string | number) => new Date(value);

/** Such as 8:42 PM, in the phone's own style. */
export const clock = (value: string | number) =>
  parse(value).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

/** Such as 17 Dec, 8:42 PM. */
export const dayAndClock = (value: string | number) =>
  parse(value).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
