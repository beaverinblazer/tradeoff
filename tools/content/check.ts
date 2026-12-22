// The content check: why these files must not ship; none for good content.
import { type LiveIds, idsOf, liveProblems } from './live.ts';
import { type ContentFile, type Problem, type Rule, readContent } from './content.ts';
import { audience } from './rules/audience.ts';
import { controls } from './rules/controls.ts';
import { diagramFit } from './rules/diagram-fit.ts';
import { freshness } from './rules/freshness.ts';
import { giveAway } from './rules/give-away.ts';
import { practice } from './rules/practice.ts';
import { cardPrompts, prompts } from './rules/prompts.ts';
import { references } from './rules/references.ts';
import { sessions } from './rules/sessions.ts';
import { sources } from './rules/sources.ts';
import { tests } from './rules/tests.ts';
import { unique } from './rules/unique.ts';

/** The rules between files. A new rule is one more function here. */
const RULES: readonly Rule[] = [
  unique,
  references,
  controls,
  tests,
  sources,
  freshness,
  audience,
  practice,
  sessions,
  prompts,
  cardPrompts,
  giveAway,
  diagramFit,
];

/**
 * `today` is a day, as 2026-12-22, and `live` the ids that are online. The rules between files run only once every file can be read:
 * a file that can't would make each reference to it look wrong.
 */
export function contentProblems(
  files: readonly ContentFile[],
  today: string,
  live: LiveIds = {},
): Problem[] {
  if (files.length === 0) return liveProblems({}, live);
  const content = readContent(files);
  if ('problems' in content) return content.problems;
  return [...RULES.flatMap((rule) => rule(content, today)), ...liveProblems(idsOf(content), live)];
}
