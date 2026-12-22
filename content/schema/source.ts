import { z } from 'zod';
import { Day, Slug, Text } from './common.ts';

/** `essay` is a first-hand account or one side of a split; no item rests on essays alone. */
export const SourceKind = z.enum(['paper', 'docs', 'postmortem', 'law', 'essay']);
export type SourceKind = z.output<typeof SourceKind>;

// The title's words may be joined by anything, as they are in a link.
const DDIA = /designing[^a-z]*data[^a-z]*intensive|\bddia|dataintensive\.net/i;

export const Source = z
  .strictObject({
    id: Slug,
    title: Text,
    url: z.url({ protocol: /^https?$/, error: 'must be a web address' }),
    kind: SourceKind,
    /** The day the link was last opened and read. */
    opened: Day,
  })
  .refine((source) => !DDIA.test(`${source.title} ${source.url}`), {
    error: 'DDIA is a book to read, not a source: name its chapters in "ddia" instead',
  });
export type Source = z.output<typeof Source>;
