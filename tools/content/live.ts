// The ids that learners may have in their saved progress: once online, an id stays, and stays what it
// was. An answer is saved under its scenario and topic, an episode under its id, an AI session and the
// decisions it found weak under their numbers. Nothing on the learner's side can follow a rename.
import { z } from 'zod';
import { type Content, type Problem, problem } from './content.ts';
import { closingUnit } from './rules/controls.ts';

/** What each id stands for, by its folder and id, as scenarios/acts-held-money. */
export const LiveIds = z.record(z.string(), z.string());
export type LiveIds = z.output<typeof LiveIds>;

/** The words in a decision's file name, 13-any-words, say which one it is. */
const wordsOf = (file: string) => file.replace(/^.*\/\d+-|\.json$/g, '');

export function idsOf(content: Content): LiveIds {
  const { course, items } = content;
  const { decisions: controls } = closingUnit(content);
  const { weekZero, final } = course.value.tests;
  const tested = new Set([...weekZero, ...final]);
  const ids = [
    ...items.decisions.map(({ file, value: { number } }) => [
      `decisions/${number}`,
      `${wordsOf(file)}${controls.has(number) ? ', a control' : ''}`,
    ]),
    ...items.notes.map(({ value }) => [`notes/${value.id}`, 'a note']),
    ...items.episodes.map(({ value: { id, ladder } }) => [
      `episodes/${id}`,
      ladder ? `an episode about decision ${ladder.decision}` : 'an episode without a decision',
    ]),
    ...items.sessions.map(({ value }) => [
      `sessions/${value.number}`,
      `${value.id}, a ${value.kind}`,
    ]),
    ...items.scenarios.map(({ value }) => [
      `scenarios/${value.id}`,
      (value.card === 'note'
        ? `a card of note ${value.note}`
        : `a ${value.card} of decision ${value.decision}`) +
        (tested.has(value.id) ? ', in the tests' : ''),
    ]),
  ];
  return Object.fromEntries(
    ids.sort(([a = ''], [b = '']) => a.localeCompare(b, 'en', { numeric: true })),
  ) as LiveIds;
}

/** The ids of the content that are not in the list. */
export const notListed = (now: LiveIds, live: LiveIds): string[] =>
  Object.keys(now).filter((id) => !Object.hasOwn(live, id));

/** What went away, or became something else, since it was online. */
export const liveProblems = (now: LiveIds, live: LiveIds): Problem[] =>
  Object.entries(live).flatMap(([id, was]) => {
    const is = now[id];
    if (is === was) return [];
    return is === undefined
      ? problem(
          id,
          '',
          `is online as ${was}, and learners may have it in their progress: bring it back under this id. ` +
            'To replace it, change its text and keep the file; for something else, add a new one beside it',
        )
      : problem(
          id,
          '',
          `is online as ${was}, and learners may have it in their progress, but here it is ${is}: ` +
            'make it again what it was, and give the new one an id of its own',
        );
  });
