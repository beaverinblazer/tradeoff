import { type Item, type Rule, placeOf, problem } from '../content.ts';

// A job title: the words that may stand before it, then the title.
const BEFORE =
  '(?:(?:senior|staff|principal|junior|lead|chief|new|good|great|busy|experienced|hands-on|software|backend|frontend|platform|data|product|project|people|security|system|systems|solution|solutions|cloud|site reliability|engineering|technical)\\s+)*';
const TITLE = `${BEFORE}(?:managers?|engineers?|architects?|developers?|programmers?|directors?|ems?|ctos?|vps?|sres?|(?:tech|technical|team|engineering|hands-on) leads?|heads? of (?:engineering|product|platform))\\b`;
const A = '(?:an?|the|our|their|its)\\s+';
const START = '(?:^|[.!?:]\\s+)';

const any = (...patterns: string[]) => patterns.map((pattern) => new RegExp(pattern, 'iu'));

/** Says who the learner is. Refused everywhere: the learner reads a prompt's persona too. */
const ABOUT_LEARNER = any(`\\b(?:learner|reader)s? (?:is|are) (?:${A})?${TITLE}`);

/** Speaks to the learner by a title. In a persona, "you" is the AI, so it is not refused there. */
const TO_YOU = any(
  `\\byou(?:\\s+are|['’]re|\\s+were|\\s+work as|\\s+join as)(?:\\s+now)?\\s+(?:${A})?${TITLE}`,
  `${START}as (?:${A})?${TITLE}\\s*,`,
  `\\bas (?:${A})?${TITLE}\\s*,[^.!?]*\\byou(?:r|['’]re)?\\b`,
  `\\byou\\b,?[^.!?,;:]*\\bas an? ${TITLE}`,
  `\\byour (?:job|role|work|life|career) as (?:${A})?${TITLE}`,
);

/**
 * Says who the text is for. In a scene the same words can be about its own people ("the report is
 * meant for managers"), so only text that teaches is held to these.
 */
const FOR_TITLES = [
  /\bEMs?\b/u,
  ...any(
    '\\bengineering managers?\\b',
    `\\b(?:course|lessons?|units?|guides?|questions?|advice|tips?|skills?|written|meant|made|aimed|intended|useful|important) (?:for|at) (?:${A})?${TITLE}`,
    `${START}for (?:${A})?${TITLE}\\s*[,:]`,
    `${START}${TITLE}\\s*:`,
    `\\b${TITLE} (?:should|must|need to|have to) (?:know|learn|ask|understand|care)\\b`,
  ),
];

/** What a text is: it teaches, it tells a scene with people of its own, or it briefs the AI. */
export type Voice = 'teaches' | 'scene' | 'persona';

const REFUSED: Record<Voice, readonly RegExp[]> = {
  teaches: [...ABOUT_LEARNER, ...TO_YOU, ...FOR_TITLES],
  scene: [...ABOUT_LEARNER, ...TO_YOU],
  persona: [...ABOUT_LEARNER, ...FOR_TITLES],
};

/** The words that name a job title as the audience, or none. */
export const audienceNamed = (text: string, voice: Voice): string | undefined =>
  REFUSED[voice].map((pattern) => pattern.exec(text)?.[0]).find((found) => found !== undefined);

/** Fields that hold no text for the learner. */
const NOT_TEXT = new Set<string | number>(['id', 'source', 'url']);

/** Fields that tell a scene, quote it, answer it or explain the answer. */
const SCENE = new Set<string | number>([
  'text',
  'newFact',
  'constraints',
  'decidedBy',
  'setting',
  'change',
  'story',
  'symptoms',
  'case',
  'pitches',
  'hiddenFlaws',
  'why',
  'cost',
  'whatFlips',
  'youPay',
  'label',
]);

type Path = (string | number)[];

/** Every text in an item, with its place. A new field is read unless it is named above. */
function texts(value: unknown, path: Path = []): { path: Path; text: string }[] {
  if (typeof value === 'string') return [{ path, text: value }];
  if (Array.isArray(value)) return value.flatMap((one, i) => texts(one, [...path, i]));
  if (typeof value !== 'object' || value === null) return [];
  return Object.entries(value).flatMap(([key, one]) =>
    NOT_TEXT.has(key) ? [] : texts(one, [...path, key]),
  );
}

const voiceOf = (path: Path): Voice => {
  if (path[0] === 'persona') return 'persona';
  return path.some((key) => SCENE.has(key)) ? 'scene' : 'teaches';
};

/** No text says it is for a job title; people inside a scene may have one. */
export const audience: Rule = ({ course, items }) => {
  // A source's title is someone else's words, so sources are not read.
  const { decisions, notes, scenarios, ladders, episodes, diagrams, sessions } = items;
  const read = (list: readonly Item<unknown>[], voice: (path: Path) => Voice) =>
    list.flatMap(({ file, value }) =>
      texts(value).flatMap(({ path, text }) => {
        const found = audienceNamed(text, voice(path));
        return found === undefined
          ? []
          : [problem(file, placeOf(path), `names a job title as its audience: "${found.trim()}"`)];
      }),
    );
  return [
    // Decisions and notes have no scene in them: a note's text teaches.
    ...read([course, ...decisions, ...notes], () => 'teaches'),
    ...read([...scenarios, ...ladders, ...episodes, ...diagrams, ...sessions], voiceOf),
  ];
};
