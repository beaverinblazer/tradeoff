import type { ItemOf } from '../../../content/schema/index.ts';
import { type Problem, type Rule, problem } from '../content.ts';
import { type Span, type Word, isTelling, sentences } from '../words.ts';

/** One thing the learner can pick, as words ready to compare. */
export interface Pickable {
  /** What it is called, by the decision and outside it: each name's words, in order. */
  names: readonly (readonly string[])[];
  /** The same names, to look one up. */
  called: ReadonlySet<string>;
  /** The telling words of its names. */
  nameWords: ReadonlySet<string>;
  /** Those, and the telling words of what is said about it: when it wins, or a choice's text. */
  allWords: ReadonlySet<string>;
}

/** Words of a scenario that give its answer away, and how. */
export interface Clue extends Span {
  how: string;
}

const stemsOf = (text: string) =>
  sentences(text)
    .flat()
    .map((word) => word.stem);

export function pickable(names: readonly string[], says: string): Pickable {
  const stems = names.map(stemsOf);
  const nameWords = stems.flat().filter(isTelling);
  return {
    names: stems,
    called: new Set(stems.map((name) => name.join(' '))),
    nameWords: new Set(nameWords),
    allWords: new Set([...nameWords, ...stemsOf(says).filter(isTelling)]),
  };
}

/** Every place where the words of `phrase` stand next to each other in a sentence. */
const placesOf = (phrase: readonly string[], sentence: readonly Word[]): Span[] =>
  phrase.length === 0
    ? []
    : sentence.flatMap((first, i) => {
        const last = sentence[i + phrase.length - 1];
        return last && phrase.every((word, j) => sentence[i + j]?.stem === word)
          ? [{ start: first.start, end: last.end }]
          : [];
      });

const inside = (a: Span, b: Span) => b.start <= a.start && a.end <= b.end;
const overlap = (a: Span, b: Span) => a.start < b.end && b.start < a.end;

/** Whether a word is part of a longer name of another option, as "React" is in "React Native". */
const isTheirs = (span: Span, sentence: readonly Word[], wrong: readonly Pickable[]) =>
  wrong
    .flatMap((other) => other.names.flatMap((name) => placesOf(name, sentence)))
    .some((theirs) => inside(span, theirs) && !inside(theirs, span));

/** Its name, or a word that belongs to it. One that belongs to every option tells nothing. */
const named = (sentence: readonly Word[], right: Pickable, wrong: readonly Pickable[]): Clue[] =>
  right.names
    .filter((name) => !wrong.every((other) => other.called.has(name.join(' '))))
    .flatMap((name) => placesOf(name, sentence))
    .filter((span) => !isTheirs(span, sentence, wrong))
    .map((span) => ({ ...span, how: 'names its answer' }));

const VERB =
  '(?:runs?|running|operates?|operating|uses?|using|owns?|maintains?|hosts?|knows?|stores?|keeps?|generates?|builds?|sends?|pays? for|rel(?:y|ies) on)';
/** What a team already has, or knows how to run, hints at what it should pick. Then the clause. */
const ALREADY = new RegExp(
  `\\b(?:already (?:has|have|had|${VERB})|(?:has|have) (?:run|used|operated|built|maintained)|(?:experienced?|expertise|skilled|familiar|comfortable|fluent) (?:with|in|at)(?: ${VERB})?)\\b([^.,;:?!]*)`,
  'gi',
);
/** A product right after such a phrase: a capital letter, and no "in" or "on" before it. */
const PRODUCT =
  /^(?: (?!(?:in|on|at|to|for|from|by|with|and)\b)[a-z-]+){0,3} (\p{Lu}[\p{L}\p{N}]+(?: \p{Lu}[\p{L}\p{N}]+)*)/u;

/** After such a phrase one word of the answer's names is enough, or a name nobody listed. */
function alreadyThere(text: string, right: Pickable, wrong: readonly Pickable[]): Clue[] {
  const pointsAt = (word: string) =>
    right.nameWords.has(word) && !wrong.every((other) => other.nameWords.has(word));
  const listed = (word: string) =>
    [right, ...wrong].some((one) => one.names.some((name) => name.includes(word)));
  return [...text.matchAll(ALREADY)].flatMap(([all, clause = ''], i, matches) => {
    const start = (matches[i]?.index ?? 0) + all.length - clause.length;
    const after = `after "${all.slice(0, all.length - clause.length)}"`;
    const pointing = sentences(clause)
      .flatMap((part) => part.filter((word) => pointsAt(word.stem) && !isTheirs(word, part, wrong)))
      .map((word) => ({
        start: start + word.start,
        end: start + word.end,
        how: `points at its answer ${after}`,
      }));
    const product = PRODUCT.exec(clause);
    const [upTo = '', name = ''] = product ?? [];
    if (!product || right.names.length === 0 || stemsOf(name).some(listed)) return pointing;
    const end = start + upTo.length;
    return [
      ...pointing,
      { start: end - name.length, end, how: `uses a name that no option lists, ${after}` },
    ];
  });
}

/** Somebody in the scene says what could be done, or the text itself calls something best. */
const PROPOSAL = new RegExp(
  [
    "(?:suggest(?:s|ed)?|propos(?:es?|ed)|recommend(?:s|ed)?|wonder(?:s|ed)?|not(?:es|ed) that|point(?:s|ed)? out|ask(?:s|ed)? (?:whether|if|why))\\b[^.;:?!]*?\\b(?:can|could|cannot (?:just|simply)|can['’]t (?:just|simply)|not (?:just|simply)|should|might|to just)",
    // What a rule or a contract "says can" happen is no proposal.
    '(?:says?|said|thinks?|thought)\\b[^.;:?!]*?\\b(?:could|should|might|needs? to|to just)',
    'should (?:just|simply)',
    "(?:can|could|should)n?['’]t we",
    'why not',
    'better to',
    'best (?:answer|option|choice|solution|design|way)',
  ]
    .map((words) => `\\b${words}\\b[^.;:?!]*`)
    .join('|'),
  'gi',
);

/** A proposal hands the answer over, whatever its words. One that names another option does not. */
function proposed(text: string, right: Pickable, wrong: readonly Pickable[]): Clue[] {
  if (right.names.length === 0) return [];
  return [...text.matchAll(PROPOSAL)].flatMap(({ 0: words, index }) => {
    const another = sentences(words).some((sentence) =>
      wrong.some((other) => named(sentence, other, [right]).length > 0),
    );
    return another
      ? []
      : [
          {
            start: index,
            end: index + words.trimEnd().length,
            how: 'lets somebody propose what to do',
          },
        ];
  });
}

/** The words of a sentence that, of all the answers, only the right one uses. */
function sharedWords(
  text: string,
  sentence: readonly Word[],
  right: Pickable,
  wrong: readonly Pickable[],
  enough: number,
): Clue[] {
  const all = [right, ...wrong].map((one) => one.allWords);
  // What each answer has in the sentence that no other has.
  const [own = [], ...others] = all.map((mine) =>
    sentence.filter(
      ({ stem: word }) =>
        mine.has(word) && all.every((other) => other === mine || !other.has(word)),
    ),
  );
  const count = (found: readonly Word[]) => new Set(found.map((word) => word.stem)).size;
  const [first] = own;
  const last = own.at(-1);
  if (!first || !last || count(own) < enough) return [];
  if (others.some((other) => count(other) >= count(own))) return [];
  const words = own
    .filter((word, i) => own.findIndex((one) => one.stem === word.stem) === i)
    .map((word) => `"${text.slice(word.start, word.end)}"`);
  const how = `shares ${words.join(', ')} with its answer and no other`;
  return [{ start: first.start, end: last.end, how }];
}

/**
 * How many such words are too many. An option is told by its name and the words that belong to it
 * too, which a fair scenario meets now and then; a choice is one line, so two are a repetition.
 */
const TOO_MANY = { option: 4, choice: 2 };

/** Every clue in a text to its answer. The same words can be a clue in more than one way. */
export const cluesIn = (text: string, right: Pickable, wrong: readonly Pickable[]): Clue[] => [
  ...sentences(text).flatMap((sentence) => named(sentence, right, wrong)),
  ...alreadyThere(text, right, wrong),
  ...proposed(text, right, wrong),
  ...sentences(text).flatMap((sentence) =>
    sharedWords(
      text,
      sentence,
      right,
      wrong,
      TOO_MANY[right.names.length > 0 ? 'option' : 'choice'],
    ),
  ),
];

/** The clues left once the allowed words are taken out, no word reported twice. */
export function giveAways(
  text: string,
  right: Pickable,
  wrong: readonly Pickable[],
  allowed: readonly string[] = [],
) {
  const clues = cluesIn(text, right, wrong).map((clue) => ({
    ...clue,
    words: text.slice(clue.start, clue.end),
  }));
  const excused = clues.filter((clue) => allowed.includes(clue.words));
  const refused = clues
    .filter((clue) => !excused.some((other) => inside(clue, other)))
    .filter((clue, i, all) => !all.slice(0, i).some((other) => overlap(clue, other)));
  return { refused, excused };
}

/** A text of a card, with its place, and what the learner picks from. */
interface Checked {
  at: string;
  text: string;
  right: Pickable;
  wrong: Pickable[];
}

type Scenario = ItemOf<'scenarios'>;
/** What a card offers, by id. */
type Offered = ReadonlyMap<string, Pickable>;

/** The texts to check. A shift shows its option on purpose, and an ask card has none to pick. */
function checkedIn(card: Scenario, options: ReadonlyMap<number, Offered>): Checked[] {
  if (card.card === 'shift' || card.card === 'ask') return [];
  const offered: Offered | undefined =
    card.card === 'fork' || card.card === 'messy'
      ? options.get(card.decision)
      : new Map(card.choices.map(({ id, text }) => [id, pickable([], text)]));
  const right = offered?.get(card.key.answer);
  if (!offered || !right) return [];
  const wrong = [...offered.values()].filter((one) => one !== right);
  return card.card === 'compare'
    ? card.cases.map(({ text }, i) => ({ at: `cases[${i}].text`, text, right, wrong }))
    : [{ at: 'text', text: card.text, right, wrong }];
}

/** A scenario's wording does not give its answer away, unless it says why it must. */
export const giveAway: Rule = ({ items }) => {
  const options = new Map(
    items.decisions.map(({ value }) => [
      value.number,
      new Map(
        value.options.map(({ id, name, givenAwayBy, winsWhen }) => [
          id,
          pickable([name, ...givenAwayBy], winsWhen),
        ]),
      ),
    ]),
  );
  return items.scenarios.flatMap(({ file, value }): Problem[] => {
    const allowed = 'namesAnswer' in value ? value.namesAnswer : [];
    const words = allowed.map((one) => one.words);
    const found = checkedIn(value, options).map(({ at, text, right, wrong }) => ({
      at,
      ...giveAways(text, right, wrong, words),
    }));
    const used = new Set(found.flatMap(({ excused }) => excused.map((clue) => clue.words)));
    return [
      ...found.flatMap(({ at, refused }) =>
        refused.map((clue) => problem(file, at, `${clue.how}: "${clue.words}"`)),
      ),
      ...words.flatMap((one, i) =>
        used.has(one)
          ? []
          : [
              problem(
                file,
                `namesAnswer[${i}].words`,
                `"${one}" excuses nothing: quote exactly what the check quotes, or take it out`,
              ),
            ],
      ),
    ];
  });
};
