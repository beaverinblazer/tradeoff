// The mock review on Today: an offer in a card of its own, never a part of the day.
import type { Session } from '@tradeoff/content/schema';
import { useEffect, useRef, useState } from 'preact/hooks';
import { aboutMinutes } from '../day/day.ts';
import { localDay } from '../schedule/days.ts';
import { SESSION_KINDS } from './kinds.ts';
import { putOffToday } from './memo.ts';
import { whenPutOff } from './words.ts';

interface MockOfferProps {
  session: Session;
  seconds: number;
}

export function MockOffer({ session, seconds }: MockOfferProps) {
  const [isPutOff, setPutOff] = useState(false);
  const status = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    // The button that was pressed is gone, and the keyboard with it.
    if (isPutOff) status.current?.focus();
  }, [isPutOff]);

  if (isPutOff) {
    return (
      <section class="offer">
        <p ref={status} tabIndex={-1}>
          The mock review is put off. {whenPutOff(session, true)}
        </p>
      </section>
    );
  }
  return (
    <section class="offer">
      <h2>If you have time: a mock review</h2>
      <p>
        {session.title}, {aboutMinutes(seconds)} in your own chat app.{' '}
        {SESSION_KINDS['mock-review'].what}
      </p>
      <p>
        {session.after === undefined
          ? 'It shows how you work through a whole design now, at the start. The ones later in the course are scored the same way, so you can see what has changed.'
          : 'Cards can’t show how you work through a whole design; this can. Each mock review is scored the same way, so you can see what changes over the course.'}{' '}
        Your day counts as done without it.
      </p>
      <p class="actions">
        <a class="button" href={`#/session/${session.number}`}>
          To the mock review
        </a>
        <button
          type="button"
          class="button"
          onClick={() => {
            putOffToday(session.number, localDay(new Date()));
            setPutOff(true);
          }}
        >
          Not now
        </button>
      </p>
    </section>
  );
}
