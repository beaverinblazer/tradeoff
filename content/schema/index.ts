// Every kind of content: its schema and the type inferred from it.
import type { z } from 'zod';
import { Decision } from './decision.ts';
import { Diagram } from './diagram.ts';
import { Episode } from './episode.ts';
import { Ladder } from './ladder.ts';
import { Note } from './note.ts';
import { Scenario } from './scenario.ts';
import { Session } from './session.ts';
import { Source } from './source.ts';

/** The schema of the items in each folder of content/. */
export const KINDS = {
  decisions: Decision,
  notes: Note,
  scenarios: Scenario,
  ladders: Ladder,
  episodes: Episode,
  diagrams: Diagram,
  sessions: Session,
  sources: Source,
} as const;
export type Kind = keyof typeof KINDS;
export type ItemOf<K extends Kind> = z.output<(typeof KINDS)[K]>;
/** Any schema that reads a T. */
export type Schema<T> = z.ZodType<T>;

export * from './common.ts';
export * from './course.ts';
export * from './decision.ts';
export * from './diagram.ts';
export * from './episode.ts';
export * from './ladder.ts';
export * from './note.ts';
export * from './scenario.ts';
export * from './session.ts';
export * from './source.ts';
