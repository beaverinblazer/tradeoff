import { type Item, type Rule, placeOf, problem } from '../content.ts';

// A job title: the words that may stand before it, then the title.
const BEFORE =
  '(?:(?:senior|staff|principal|junior|lead|chief|new|good|great|busy|experienced|hands-on|software|backend|frontend|platform|data|product|project|people|security|system|systems|solution|solutions|cloud|site reliability|engineering|technical)\\s+)*';
const TITLE = `${BEFORE}(?:managers?|engineers?|architects?|developers?|programmers?|directors?|cto|ctos|vps?|sres?|(?:tech|technical|team|engineering|hands-on) leads?|heads? of (?:engineering|product|platform))\\b`;
const A = '(?:an?|the|our|their|its)\\s+';

const any = (...patterns: string[]) => patterns.map((pattern) => new RegExp(pattern, 'iu'));

/** Text that says who the learner is. In a prompt's persona too: the learner reads the prompt. */
const ABOUT_LEARNER = [
  /\bEMs?\b/u,
  ...any(
    '\\bengineering managers?\\b',
    `\\b(?:learner|reader)s? (?:is|are) (?:${A})?${TITLE}`,
    `\\b(?:course|lessons?|units?|questions?|advice|tips?|skills?|written|meant|made|aimed|intended|useful|important) (?:for|at) (?:${A})?${TITLE}`,
    `(?:^|[.!?:]\\s+)for (?:${A})?${TITLE}\\s*[,:]`,
    `\\b${TITLE} (?:should|must|need to|have to) (?:know|learn|ask|understand|care)\\b`,
  ),
];

/** Text that gives "you" a title. A persona's "you" is the AI, so it is not read there. */
const ABOUT_YOU = any(
  `\\byou(?:\\s+are|['’]re|\\s+were|\\s+work as|\\s+join as)(?:\\s+now)?\\s+(?:${A})?${TITLE}`,
  `\\bas (?:${A})?${TITLE}\\s*,[^.!?]*\\byou(?:r|['’]re)?\\b`,
  `\\byou\\b,?[^.!?,;:]*\\bas an? ${TITLE}`,
  `\\byour (?:job|role|work|life|career) as (?:${A})?${TITLE}`,
);

/** Fields that hold no text for the learner. */
const NOT_TEXT = new Set(['id', 'source', 'url']);

/** Every text in an item, with its place. A new field is read unless it is named above. */
function texts(
  value: unknown,
  path: (string | number)[] = [],
): { path: typeof path; text: string }[] {
  if (typeof value === 'string') return [{ path, text: value }];
  if (Array.isArray(value)) return value.flatMap((one, i) => texts(one, [...path, i]));
  if (typeof value !== 'object' || value === null) return [];
  return Object.entries(value).flatMap(([key, one]) =>
    NOT_TEXT.has(key) ? [] : texts(one, [...path, key]),
  );
}

/** The words that name a job title as the audience, or none. */
export function audienceNamed(text: string, persona = false): string | undefined {
  const patterns = persona ? ABOUT_LEARNER : [...ABOUT_LEARNER, ...ABOUT_YOU];
  return patterns.map((pattern) => pattern.exec(text)?.[0]).find((found) => found !== undefined);
}

/** No text says it is for a job title; people inside a scenario may have one. */
export const audience: Rule = ({ course, items }) => {
  // A source's title is someone else's words.
  const { decisions, notes, scenarios, ladders, episodes, diagrams, sessions } = items;
  const read: Item<unknown>[] = [
    course,
    ...decisions,
    ...notes,
    ...scenarios,
    ...ladders,
    ...episodes,
    ...diagrams,
    ...sessions,
  ];
  return read.flatMap(({ file, value }) =>
    texts(value).flatMap(({ path, text }) => {
      const found = audienceNamed(text, path[0] === 'persona');
      return found === undefined
        ? []
        : [problem(file, placeOf(path), `names a job title as its audience: "${found.trim()}"`)];
    }),
  );
};
