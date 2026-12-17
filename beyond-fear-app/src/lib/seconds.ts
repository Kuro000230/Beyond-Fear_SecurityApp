import { useEffect, useState } from 'react';

/** Whole seconds between now and a moment, updated while it is on screen. */
export function useSecondsFrom(moment: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, []);
  return Math.abs(now - moment) / 1000;
}
