// Where the AI sessions plug into the day: which one is due, and its screen. None is, until both are
// built; the day already gives a due one the place of the episode.
import type { Session } from '@tradeoff/content/schema';
import type { JSX } from 'preact';
import type { Content } from '../content/content.ts';
import type { ProgressStore } from '../progress/store.ts';
import type { LocalDay } from '../schedule/days.ts';
import type { History } from '../schedule/history.ts';

export interface SessionScreenProps {
  session: Session;
  content: Content;
  store: ProgressStore;
  /** It is done and recorded, or put off: then `due` no longer names it, and the day goes on. */
  onNext: () => void;
}

export interface Sessions {
  due: (content: Content, history: History, today: LocalDay) => Session | undefined;
  Screen: (props: SessionScreenProps) => JSX.Element | null;
}

export const noSessions: Sessions = { due: () => undefined, Screen: () => null };
