import { z } from 'zod';
import { Area, Citations, CodeNumber, Day, DdiaChapters, Slug, Text } from './common.ts';

/** 2 to 4 lines of facts. Its practice, if it has any, is the scenarios that name it. */
export const Note = z.strictObject({
  id: Slug,
  area: Area,
  title: Text,
  text: Text,
  /** The decisions that need these facts; none for a topic with no real choice in it. */
  decisions: z.array(CodeNumber),
  /** Only on fast-moving content: when it was last checked. */
  checked: Day.optional(),
  sources: Citations,
  ddia: DdiaChapters.optional(),
});
export type Note = z.output<typeof Note>;
