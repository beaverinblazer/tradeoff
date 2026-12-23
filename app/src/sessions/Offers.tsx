// The AI sessions Today offers beside the day, each in a card of its own: a mock review, and after the
// course the session of the month.
import type { Session } from '@tradeoff/content/schema';
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { type Day, aboutMinutes } from '../day/day.ts';
import { Tile } from '../look/Rows.tsx';
import { localDay } from '../schedule/days.ts';
import { SESSION_KINDS } from './kinds.ts';
import { putOffToday } from './memo.ts';
import { MONTHLY_PUT_OFF, doneBefore, whenPutOff } from './words.ts';

interface OfferProps {
  session: Session;
  seconds: number;
  title: string;
  /** The words of the link to its screen. */
  go: string;
  /** Said once it is put off. */
  putOff: string;
  /** Why it is offered. */
  children: ComponentChildren;
}

function Offer({ session, seconds, title, go, putOff, children }: OfferProps) {
  const [isPutOff, setPutOff] = useState(false);
  const status = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    // The button that was pressed is gone, and the keyboard with it.
    if (isPutOff) status.current?.focus();
  }, [isPutOff]);

  if (isPutOff) {
    return (
      <section class="offer panel">
        <p ref={status} tabIndex={-1}>
          {putOff}
        </p>
      </section>
    );
  }
  return (
    <section class="offer panel">
      <header>
        <Tile icon="chat" />
        <h2>{title}</h2>
      </header>
      <p>
        {session.title}, {aboutMinutes(seconds)} in your own chat app.{' '}
        {SESSION_KINDS[session.kind].what}
      </p>
      <p>{children} Your day counts as done without it.</p>
      <p class="actions">
        <a class="button" href={`#/session/${session.number}`}>
          {go}
        </a>
        <button
          type="button"
          class="button plain"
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

export function MockOffer({ session, seconds, comesBack }: NonNullable<Day['mockReview']>) {
  return (
    <Offer
      session={session}
      seconds={seconds}
      title="If you have time: a mock review"
      go="To the mock review"
      putOff={`The mock review is put off. ${whenPutOff(session, comesBack)}`}
    >
      {session.after === undefined
        ? 'It shows how you work through a whole design now, at the start. The ones later in the course are scored the same way, so you can see what has changed.'
        : 'Cards can’t show how you work through a whole design; this can. Each mock review is scored the same way, so you can see what changes over the course.'}
    </Offer>
  );
}

export function MonthlyOffer({ session, seconds, last }: NonNullable<Day['monthly']>) {
  return (
    <Offer
      session={session}
      seconds={seconds}
      title="Once a month: an AI session"
      go="To the AI session"
      putOff={`The AI session is put off. ${MONTHLY_PUT_OFF}`}
    >
      {last ? doneBefore(last) : 'You have not done this one yet.'}
    </Offer>
  );
}
