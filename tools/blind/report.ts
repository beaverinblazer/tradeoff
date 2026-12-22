// What the runs said, item by item, next to the key.
import { creditOf } from '../../app/src/cards/grade.ts';
import { type Scenario, sideOf } from '../../content/schema/index.ts';
import type { Batch, Said } from './batch.ts';
import type { BlindItem } from './items.ts';
import { quotedByAll } from './phrases.ts';
import { RUNS, fingerprint } from './sheets.ts';

/** `near`: not the key's answer, but one the key already gives credit for. */
export type Verdict = 'key' | 'near' | 'other';

function ofAsk({ questions }: Extract<Scenario, { card: 'ask' }>, picks: readonly string[]) {
  const total = (worths: readonly number[]) => worths.reduce((sum, worth) => sum + worth, 0);
  const most = total(
    questions
      .map(({ worth }) => worth)
      .sort((a, b) => b - a)
      .slice(0, 2),
  );
  const got = total(questions.filter(({ id }) => picks.includes(id)).map(({ worth }) => worth));
  return got === most ? 'key' : 'other';
}

const BY_CREDIT = { right: 'key', partial: 'near', wrong: 'other' } as const;

/** One run's answer next to the key; its reason is looked at apart. */
export function verdictOf({ source }: BlindItem, { picks, number }: Said): Verdict {
  const [pick] = picks;
  if ('episode' in source) {
    const { exercise } = source.episode;
    if (exercise.kind === 'estimate') {
      const { low, high } = exercise.key;
      return number !== undefined && number >= low && number <= high ? 'key' : 'other';
    }
    return BY_CREDIT[creditOf({ accepted: [], ...exercise.key }, pick)];
  }
  const { card } = source;
  if (card.card === 'ask') return ofAsk(card, picks);
  if (card.card !== 'shift') return BY_CREDIT[creditOf(card.key, pick)];
  if (pick === card.key.answer) return 'key';
  return sideOf(pick as typeof card.key.answer) === sideOf(card.key.answer) ? 'near' : 'other';
}

/** The key's own reason, on a fork. */
function reasonOf({ source }: BlindItem): string | undefined {
  if ('card' in source) return source.card.card === 'fork' ? source.card.key.reason : undefined;
  const { exercise } = source.episode;
  return exercise.kind === 'fork' ? exercise.key.reason : undefined;
}

/** The right answer; for an ask card what each question is worth, for an estimate its range. */
export function keyOf({ source }: BlindItem): string {
  if ('card' in source) {
    const { card } = source;
    return card.card === 'ask'
      ? card.questions.map(({ id, worth }) => `${id} ${worth}`).join(', ')
      : card.key.answer;
  }
  const { exercise } = source.episode;
  return exercise.kind === 'estimate'
    ? `${exercise.key.low} to ${exercise.key.high}`
    : exercise.key.answer;
}

const allTextOf = ({ text, question, choices, reasons = [] }: BlindItem) =>
  [text, question, ...[...choices, ...reasons].map((one) => one.text)].join('\n');

const WEIGHT = ['', 'clear at once', 'needed a look', 'made the runs hesitate'];

export interface Judged {
  item: BlindItem;
  said: readonly Said[];
  /** Why the writer has to do something about it; none if it can stay as it is. */
  todo: string[];
  /** The middle one of the runs' weights. */
  weight: number;
}

export function judge(item: BlindItem, answers: readonly Said[], isChanged: boolean): Judged {
  const said = [...answers].sort((a, b) => a.run - b.run);
  const having = (test: (one: Said) => boolean) => said.filter(test).map(({ run }) => run);
  const runs = (list: readonly number[]) =>
    `${list.length === 1 ? 'run' : 'runs'} ${list.join(', ')}`;

  const missing = RUNS.filter((run) => !said.some((one) => one.run === run));
  const other = having((one) => verdictOf(item, one) === 'other');
  const near = having((one) => verdictOf(item, one) === 'near');
  const reason = reasonOf(item);
  const forAnother = having(
    (one) => reason !== undefined && verdictOf(item, one) === 'key' && one.reason !== reason,
  );
  const shared =
    missing.length > 0
      ? []
      : quotedByAll(
          allTextOf(item),
          said.map(({ giveAway }) => giveAway),
        );
  const weights = said.map(({ weighing }) => weighing).sort((a, b) => a - b);
  return {
    item,
    said,
    weight: weights[Math.floor(weights.length / 2)] ?? 0,
    todo: [
      ...(isChanged ? ['has changed since this sheet: run it again'] : []),
      ...(missing.length > 0 ? [`no answer from ${runs(missing)}`] : []),
      ...(other.length > 0 ? [`not as the key in ${runs(other)}: contested, or reworded`] : []),
      ...(near.length > 0
        ? [
            'card' in item.source && item.source.card.card === 'shift'
              ? `the key's direction, but another strength, in ${runs(near)}`
              : `an accepted answer, not the best one, in ${runs(near)}`,
          ]
        : []),
      ...(forAnother.length > 0
        ? [`the key's answer for another reason in ${runs(forAnother)}`]
        : []),
      ...shared.map((phrase) => `all runs quote “${phrase}”: reword it, and run it again`),
    ],
  };
}

/** Every item of a batch with what was said about it; `gone` are ids no longer in the content. */
export function judgeBatch(
  batch: Batch,
  items: readonly BlindItem[],
  said: readonly Said[],
): { judged: Judged[]; gone: string[] } {
  const byId = new Map(items.map((item) => [item.id, item]));
  const ids = Object.keys(batch.shown);
  return {
    judged: ids.flatMap((id) => {
      const item = byId.get(id);
      if (!item) return [];
      const answers = said.filter((one) => one.id === id);
      return [judge(item, answers, fingerprint(item) !== batch.shown[id])];
    }),
    gone: ids.filter((id) => !byId.has(id)),
  };
}

const answerIn = ({ picks, number }: Said) =>
  number === undefined ? picks.join(' + ') : String(number);

/** The `runs` of the item's key, to copy into its file. Estimates and outages have none. */
function runsLine({ item: { source }, said }: Judged): string[] {
  const hasRuns =
    'card' in source ||
    source.episode.exercise.kind === 'fork' ||
    source.episode.exercise.kind === 'flaw';
  if (!hasRuns || said.length < RUNS.length) return [];
  const isAsk = 'card' in source && source.card.card === 'ask';
  return [`  "runs": ${JSON.stringify(said.map(({ picks }) => (isAsk ? picks : picks[0])))}`];
}

function linesOf(judged: Judged): string[] {
  const { item, said, todo } = judged;
  const reason = reasonOf(item);
  return [
    `${item.id} (${item.about}); key: ${keyOf(item)}${reason === undefined ? '' : `, because ${reason}`}`,
    ...todo.map((what) => `  ! ${what}`),
    ...said.map((one) => {
      const { run, second, why, weighing, between, giveAway } = one;
      return [
        `  run ${run}: ${answerIn(one)}${one.reason === undefined ? '' : `, because ${one.reason}`}`,
        ...(second === undefined ? [] : [`second ${second}`]),
        ...(why === '' ? [] : [`(${why})`]),
        `weighing ${weighing}${between.length > 0 ? `, ${between.join(' or ')}` : ''}`,
        ...giveAway.map((phrase) => `quotes “${phrase}”`),
      ].join('; ');
    }),
    ...runsLine(judged),
  ];
}

/** How much weighing the cards of each subject took. */
function weights(judged: readonly Judged[]): string[] {
  const subjects = Map.groupBy(
    judged.filter(({ weight }) => weight > 0),
    ({ item }) => item.subject,
  );
  return [...subjects].map(([subject, items]) => {
    const counted = [1, 2, 3].map(
      (weight) => `${items.filter((one) => one.weight === weight).length} ${WEIGHT[weight] ?? ''}`,
    );
    return `  ${subject}: ${counted.join(', ')}`;
  });
}

export function reportText({
  judged,
  gone,
}: {
  judged: readonly Judged[];
  gone: readonly string[];
}): string {
  const open = judged.filter(({ todo }) => todo.length > 0);
  const rest = judged.filter(({ todo }) => todo.length === 0);
  const block = (list: readonly Judged[]) => list.flatMap((one) => [...linesOf(one), '']);
  return [
    ...(open.length > 0 ? [`TO LOOK AT (${open.length})`, '', ...block(open)] : []),
    ...(rest.length > 0 ? [`AS THE KEY IN ALL RUNS (${rest.length})`, '', ...block(rest)] : []),
    ...gone.map((id) => `${id} is no longer in the content`),
    'HOW MUCH WEIGHING IT TOOK (of a decision’s ten cards: 3, 5 and 2)',
    ...weights(judged),
    '',
    `${rest.length} of ${judged.length} items are as the key in all three runs.`,
  ].join('\n');
}
