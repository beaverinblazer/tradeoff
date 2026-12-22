// FIXTURE: a small made-up course with an AI session of every kind. None of it is course content.
import { Episode, Session } from '@tradeoff/content/schema';
import { cards, library } from '../cards/fixture.ts';
import type { SessionCourse } from './course.ts';

const line = (dimension: string, start: string) => ({
  dimension,
  scores: [
    `${start} nothing`,
    `${start} something vague`,
    `${start} one thing that fits`,
    `${start} what matters here`,
    `${start} what matters most, and says why`,
  ],
});

const GUIDE = [
  line('Flaws found', 'Finds'),
  line('Questions', 'Asks'),
  line('Trade-offs', 'Weighs'),
  line('Stays a reviewer', 'Leaves the owner'),
];

const episode = (id: string, place: number, title: string, steps?: number[], unit = 1) =>
  Episode.parse({
    id,
    unit,
    place,
    title: `FIXTURE: ${title}`,
    story: 'FIXTURE: a made-up paragraph.',
    exercise: {
      kind: 'estimate',
      question: 'FIXTURE: how many a second?',
      unit: 'orders',
      key: { low: 1, high: 10, why: 'FIXTURE: a made-up sum' },
    },
    ...(steps ? { ladder: { decision: 13, steps } } : {}),
  });

const session = (number: number, kind: string, title: string, more: object = {}) =>
  Session.parse({
    id: `fixture-${kind}`,
    number,
    kind,
    title: `FIXTURE: ${title}`,
    version: 2,
    decisions: [13],
    persona:
      'You are Dana, a senior engineer who has built this twice before. Friendly, sure of yourself, a little short of time.',
    case: 'FIXTURE: every order goes to the kitchen, the courier and the invoices one after the other, and the customer waits for all three. It has always worked. We ship it in three weeks.',
    guide: GUIDE,
    ...more,
  });

export const FLAWS = [
  'FIXTURE: one slow service holds up every order',
  'FIXTURE: a repeated call sends a second courier',
];

export const PITCHES = [
  'FIXTURE: gift cards in every currency, by summer.',
  'FIXTURE: a calendar that is written again.',
  'FIXTURE: reminders by text message.',
];
export const PITCH_FLAWS = [
  'FIXTURE: nobody has asked for the cards',
  'FIXTURE: the calendar is full by May',
  'FIXTURE: the reminders cost more than they save',
];

export const course: SessionCourse = {
  ...library,
  course: {
    units: [
      { number: 1, title: 'FIXTURE: first', kind: 'normal' },
      { number: 2, title: 'FIXTURE: closing', kind: 'closing' },
    ],
    tests: { weekZero: [], final: [] },
  },
  scenarios: cards,
  episodes: [
    episode('fixture-start', 1, 'the first day', [1, 2]),
    episode('fixture-rush', 2, 'twelve o’clock', [3]),
    episode('fixture-rain', 3, 'a wet Friday'),
    episode('fixture-snow', 4, 'the first snow'),
    episode('fixture-end', 5, 'the last day'),
    episode('fixture-after', 1, 'one more', undefined, 2),
  ],
  sessions: [
    session(1, 'mock-review', 'cars by the minute', {
      checkpoint: 0,
      decisions: [],
      guide: [...GUIDE, line('Scope', 'Asks for')],
    }),
    session(2, 'boss-fight', 'the order chain', {
      after: 'fixture-rush',
      unit: 1,
      hiddenFlaws: FLAWS,
    }),
    session(3, 'field-mission', 'who waits for whom', {
      after: 'fixture-rain',
      case: 'FIXTURE: ask of one design at work: “who waits here for whose answer, and what if none comes?”',
    }),
    session(4, 'your-design', 'a kitchen screen', {
      after: 'fixture-snow',
      case: 'FIXTURE: sketch how a new order reaches the kitchen’s screen, also when the network is down.',
    }),
    session(5, 'teach-back', 'why a queue', {
      after: 'fixture-end',
      case: 'FIXTURE: explain in two minutes when nobody has to wait for an answer.',
    }),
    session(6, 'challenge-drill', 'gift cards', {
      after: 'fixture-after',
      decisions: [],
      case: undefined,
      pitches: PITCHES,
      hiddenFlaws: PITCH_FLAWS,
    }),
  ],
};
