import { useCallback, useEffect, useMemo, useState } from 'preact/hooks';
import type { Content } from '../content/content.ts';
import type { ProgressStore } from '../progress/store.ts';
import { type LocalDay, localDay } from '../schedule/days.ts';
import { deckOf } from '../schedule/deck.ts';
import { type Day, dayOf } from './day.ts';
import type { Sessions } from './sessions.ts';

/** Works out the day as it is at the moment of the call. */
export function useDayNow(content: Content, store: ProgressStore, sessions: Sessions): () => Day {
  const deck = useMemo(() => deckOf(content), [content]);
  return useCallback(() => {
    const now = new Date();
    const { history } = store.state;
    return dayOf(content, deck, history, now, sessions.due(content, history, localDay(now)));
  }, [content, deck, store, sessions]);
}

/** Today's date, also in a tab that was left open overnight. */
export function useToday(): LocalDay {
  const [today, setToday] = useState(() => localDay(new Date()));
  useEffect(() => {
    const look = () => {
      setToday(localDay(new Date()));
    };
    document.addEventListener('visibilitychange', look);
    addEventListener('focus', look);
    return () => {
      document.removeEventListener('visibilitychange', look);
      removeEventListener('focus', look);
    };
  }, []);
  return today;
}
