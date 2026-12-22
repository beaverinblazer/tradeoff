import { useCallback, useEffect, useMemo, useState } from 'preact/hooks';
import { timesOf } from '../cards/reading.ts';
import type { Content } from '../content/content.ts';
import type { ProgressStore } from '../progress/store.ts';
import { type LocalDay, localDay } from '../schedule/days.ts';
import { deckOf } from '../schedule/deck.ts';
import type { History } from '../schedule/history.ts';
import { readMemo } from '../sessions/memo.ts';
import { type Day, dayOf } from './day.ts';

/** Works out the day as it is at the moment of the call, from the log or from another one. */
export type DayNow = (history?: History) => Day;

export function useDayNow(content: Content, store: ProgressStore): DayNow {
  const deck = useMemo(() => deckOf(content, timesOf(content)), [content]);
  return useCallback(
    (history = store.state.history) => {
      const { putOff, asked } = readMemo();
      return dayOf(content, deck, history, new Date(), putOff, asked);
    },
    [content, deck, store],
  );
}

/** Today's date, also in a tab that was left open overnight, and a way to look at the clock again. */
export function useToday(): [LocalDay, () => void] {
  const [today, setToday] = useState(() => localDay(new Date()));
  const look = useCallback(() => {
    setToday(localDay(new Date()));
  }, []);
  useEffect(() => {
    document.addEventListener('visibilitychange', look);
    addEventListener('focus', look);
    return () => {
      document.removeEventListener('visibilitychange', look);
      removeEventListener('focus', look);
    };
  }, [look]);
  return [today, look];
}
