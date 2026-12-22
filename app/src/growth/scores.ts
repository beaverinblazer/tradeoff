// What the AI sessions gave, one line for each time a session was done with scores.
import type { Session } from '@tradeoff/content/schema';
import { dayInWords } from '../progress/words.ts';
import { type History, sessionsOnce } from '../schedule/history.ts';
import { SESSION_KINDS } from '../sessions/kinds.ts';

/** The most a chat can give for one line of a guide. */
const MOST = 4;

export interface SessionScore {
  id: string;
  label: string;
  points: number;
  most: number;
}

/** In the order they were done; one that has no scores, or has left the course, is not told. */
export const sessionScores = (sessions: readonly Session[], history: History): SessionScore[] =>
  sessionsOnce(history.sessions).flatMap((done) => {
    const session = sessions.find(({ number }) => number === done.session);
    if (!session || !('scores' in done)) return [];
    const own = done.source === 'self' ? ', tapped in by you' : '';
    return {
      id: `${done.at} ${done.session}`,
      label: `${SESSION_KINDS[session.kind].name}: ${session.title}, ${dayInWords(done.day)}${own}`,
      points: done.scores.reduce((sum, score) => sum + score, 0),
      most: done.scores.length * MOST,
    };
  });
