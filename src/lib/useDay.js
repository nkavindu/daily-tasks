import { useCallback, useEffect, useState } from 'react';
import { dayFromHash } from './dates.js';

/**
 * The day on screen, kept in the address (…/#2026-12-30) so that refresh, back and
 * bookmarks return to it. Today has no # part, so the plain address always opens today.
 */
export function useDay(today) {
  const [picked, setPicked] = useState(() => dayFromHash(window.location.hash));
  const day = picked ?? today;

  useEffect(() => {
    const follow = () => setPicked(dayFromHash(window.location.hash));
    window.addEventListener('popstate', follow);
    return () => window.removeEventListener('popstate', follow);
  }, []);

  const goTo = useCallback(
    (key) => {
      if (key === day) return;
      const { pathname, search } = window.location;
      const isToday = key === today;
      window.history.pushState(null, '', isToday ? pathname + search : `#${key}`);
      setPicked(isToday ? null : key);
    },
    [day, today]
  );

  return [day, goTo];
}
