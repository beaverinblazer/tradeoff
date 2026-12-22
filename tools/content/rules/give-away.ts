import type { ItemOf } from '../../../content/schema/index.ts';
import { type Problem, type Rule, problem } from '../content.ts';
import { type Span, type Word, isTelling, sentences } from '../words.ts';

/** One thing the learner can pick, as the words that belong to it. */
export interface Pickable {
  /** What it is called, by the decision and outside it. */
  names: readonly string[];
  /** What is said about it: when it wins, or the text of a choice. */
  says: string;
}

/** Words of a scenario that give its answer away, and how. */
export interface Clue extends Span {
  how: string;
}

const stemsOf = (text: string) =>
  sentences(text)
    .flat()
    .map((word) => word.stem);
const tellingWords = (texts: readonly string[]) =>
  new Set(texts.flatMap(stemsOf).filter(isTelling));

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

/** Its name, or a word that belongs to it. One that belongs to every option tells nothing. */
function named(sentence: readonly Word[], right: Pickable, wrong: readonly Pickable[]): Clue[] {
  const everywhere = (name: string) =>
    wrong.every((other) => other.names.some((one) => stemsOf(one).join() === name));
  return right.names
    .map(stemsOf)
    .filter((name) => !everywhere(name.join()))
    .flatMap((name) => placesOf(name, sentence))
    .map((span) => ({ ...span, how: 'names its answer' }));
}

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

/** After such a phrase one word of the answer's names is enough, or a product nobody listed. */
function alreadyThere(text: string, right: Pickable, wrong: readonly Pickable[]): Clue[] {
  const others = wrong.map((one) => tellingWords(one.names));
  const own = [...tellingWords(right.names)].filter(
    (word) => !others.every((other) => other.has(word)),
  );
  const listed = new Set([right, ...wrong].flatMap((one) => one.names.flatMap(stemsOf)));
  return [...text.matchAll(ALREADY)].flatMap(([all, clause = ''], i, matches) => {
    const start = (matches[i]?.index ?? 0) + all.length - clause.length;
    const after = `after "${all.slice(0, all.length - clause.length)}"`;
    const pointing = sentences(clause)
      .flat()
      .filter((word) => own.includes(word.stem))
      .map((word) => ({
        start: start + word.start,
        end: start + word.end,
        how: `points at its answer ${after}`,
      }));
    const product = PRODUCT.exec(clause);
    const [upTo = '', name = ''] = product ?? [];
    if (!product || right.names.length === 0 || stemsOf(name).some((word) => listed.has(word)))
      return pointing;
    const end = start + upTo.length;
    return [
      ...pointing,
      { start: end - name.length, end, how: `names a product that no option lists, ${after}` },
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
  sentence: readonly Word[],
  right: Pickable,
  wrong: readonly Pickable[],
  enough: number,
): Clue[] {
  const words = (one: Pickable) => tellingWords([...one.names, one.says]);
  const all = [right, ...wrong].map(words);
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
  const how = `shares ${count(own)} words with its answer and no other`;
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
    sharedWords(sentence, right, wrong, TOO_MANY[right.names.length > 0 ? 'option' : 'choice']),
  ),
];

const inside = (a: Span, b: Span) => b.start <= a.start && a.end <= b.end;
const overlap = (a: Span, b: Span) => a.start < b.end && b.start < a.end;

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

type Decision = ItemOf<'decisions'>;
type Scenario = ItemOf<'scenarios'>;

const pick = <T extends { id: string }>(
  list: readonly T[],
  answer: string,
  as: (one: T) => Pickable,
) => {
  const right = list.find((one) => one.id === answer);
  return right && { right: as(right), wrong: list.filter((one) => one !== right).map(as) };
};

/** The texts to check. A shift shows its option on purpose, and an ask card has none to pick. */
function checkedIn(card: Scenario, decisions: ReadonlyMap<number, Decision>): Checked[] {
  if (card.card === 'shift' || card.card === 'ask') return [];
  const picks =
    card.card === 'fork' || card.card === 'messy'
      ? pick(decisions.get(card.decision)?.options ?? [], card.key.answer, (option) => ({
          names: [option.name, ...option.givenAwayBy],
          says: option.winsWhen,
        }))
      : pick(card.choices, card.key.answer, (choice) => ({ names: [], says: choice.text }));
  if (!picks) return [];
  return card.card === 'compare'
    ? card.cases.map(({ text }, i) => ({ at: `cases[${i}].text`, text, ...picks }))
    : [{ at: 'text', text: card.text, ...picks }];
}

/** A scenario's wording does not give its answer away, unless it says why it must. */
export const giveAway: Rule = ({ items }) => {
  const decisions = new Map(items.decisions.map(({ value }) => [value.number, value]));
  return items.scenarios.flatMap(({ file, value }): Problem[] => {
    const allowed = 'namesAnswer' in value ? value.namesAnswer : [];
    const words = allowed.map((one) => one.words);
    const found = checkedIn(value, decisions).map(({ at, text, right, wrong }) => ({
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
          : [problem(file, `namesAnswer[${i}].words`, `"${one}" gives nothing away: take it out`)],
      ),
    ];
  });
};
