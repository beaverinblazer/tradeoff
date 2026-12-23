// An AI session at its own address: when it is a part of today, it stands under the day's bar.
import { useMemo } from 'preact/hooks';
import type { Content } from '../content/content.ts';
import type { ProgressStore } from '../progress/store.ts';
import { useProgress } from '../progress/useProgress.ts';
import { SessionScreen } from '../sessions/SessionScreen.tsx';
import { titleOf, totals } from './day.ts';
import { useDayNow } from './useDay.ts';

interface SessionOfDayProps {
  number: number;
  course: Content;
  store: ProgressStore;
}

export function SessionOfDay({ number, course, store }: SessionOfDayProps) {
  const { ready, history } = useProgress(store);
  const dayNow = useDayNow(course, store);
  const today = useMemo(() => {
    const session = course.sessions.find((one) => one.number === number);
    if (!ready || !session) return undefined;
    const day = dayNow();
    const title = titleOf({ part: 'session', session });
    return day.parts.some((part) => part.title === title) ? totals(day) : undefined;
  }, [ready, history, dayNow, course, number]);
  return (
    <SessionScreen number={number} course={course} store={store} {...(today ? { today } : {})} />
  );
}
