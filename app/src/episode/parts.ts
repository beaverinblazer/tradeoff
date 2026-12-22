// An episode as the parts a learner goes through, and what each asks and says. Pure functions.
import {
  type Decision,
  type Diagram,
  type Episode,
  type Exercise,
  type Ladder,
  type Note,
  partsAt,
} from '@tradeoff/content/schema';
import { type Feedback, pickGroups } from '../cards/feedback.ts';
import { type Given, gradePick } from '../cards/grade.ts';
import { decisionOf, found, optionNames, optionOf, sourcesOf } from '../cards/library.ts';
import { inUnit, numberFrom, written } from '../cards/number.ts';
import { type Question, missingFrom, named } from '../cards/question.ts';
import { shuffled } from '../cards/shuffle.ts';
import type { Content } from '../content/content.ts';
import type { Marks } from '../diagram/words.ts';
import type { Result } from '../schedule/history.ts';

/** One part after the other: the exercise with its story, each ladder step, the notes. */
export type Part =
  | { is: 'exercise' }
  | { is: 'step'; ladder: Ladder; decision: Decision; step: number }
  | { is: 'notes'; notes: readonly Note[] };

export function partsOf(episode: Episode, content: Content): Part[] {
  const { ladder: taught, notes } = episode;
  const steps = taught
    ? taught.steps.map((step): Part => {
        const ladder = found(
          content.ladders.find(({ decision }) => decision === taught.decision),
          `ladder of decision ${taught.decision}`,
        );
        return { is: 'step', ladder, decision: decisionOf(taught.decision, content), step };
      })
    : [];
  const shown = notes.map((id) =>
    found(
      content.notes.find((note) => note.id === id),
      `note "${id}"`,
    ),
  );
  return [
    { is: 'exercise' },
    ...steps,
    ...(shown.length > 0 ? [{ is: 'notes', notes: shown } as const] : []),
  ];
}

/** The diagram an episode shows, if it has one. */
export const diagramOf = ({ diagram }: Episode, { diagrams }: Content) =>
  diagram && {
    step: diagram.step,
    diagram: found(
      diagrams.find(({ id }) => id === diagram.id),
      `diagram "${diagram.id}"`,
    ),
  };

/** A part of a diagram in words: "Cache", or "App to Server: orders". */
export function partName({ boxes, arrows }: Diagram, id: string): string {
  const label = (box: string) => boxes.find((one) => one.id === box)?.label ?? '';
  const arrow = arrows.find((one) => one.id === id);
  if (!arrow) return label(id);
  const ends = `${label(arrow.start)} to ${label(arrow.end)}`;
  return arrow.label === undefined ? ends : `${ends}: ${arrow.label}`;
}

export const episodeName = ({ unit, place }: Pick<Episode, 'unit' | 'place'>) =>
  `Episode ${unit}.${place}`;

export function exerciseQuestion({ id, exercise }: Episode): Question {
  const base = {
    about: 'The story',
    scenes: [],
    items: [],
    lettered: false,
    picks: 1,
    asksCost: false,
  } as const;
  switch (exercise.kind) {
    case 'fork':
      return {
        ...base,
        heading: exercise.question,
        label: 'What would you do?',
        items: shuffled(exercise.choices, id),
        lettered: true,
        reasons: shuffled(exercise.reasons, id),
      };
    case 'flaw':
      return { ...base, heading: exercise.question, label: 'The part' };
    case 'estimate':
      return {
        ...base,
        heading: exercise.question,
        label: 'Your estimate',
        asksNumber: { unit: exercise.unit },
      };
    case 'outage':
      return {
        ...base,
        heading: 'What happened?',
        scenes: [{ text: exercise.symptoms }],
        label: 'The cause',
        items: shuffled(exercise.choices, id),
      };
  }
}

/** What can be tapped in the diagram: every part for a flaw, and what a fork's choices name. */
export function tappable({ exercise, diagram: at }: Episode, diagram: Diagram): string[] {
  if (exercise.kind === 'flaw') return partsAt(diagram, at?.step ?? 1);
  return exercise.kind === 'fork' ? exercise.choices.flatMap(({ part }) => part ?? []) : [];
}

/** The answers a tapped part stands for; a fork may have more than one for the same part. */
export const answersAt = (exercise: Exercise, part: string): string[] =>
  exercise.kind === 'fork'
    ? exercise.choices.flatMap((choice) => (choice.part === part ? [choice.id] : []))
    : [part];

/** The learner's part and, once they have answered, the best one. */
export function marksOf(exercise: Exercise, { picks }: Given, isAnswered: boolean): Marks {
  if (exercise.kind !== 'fork' && exercise.kind !== 'flaw') return {};
  const partOf = (answer: string | undefined) =>
    exercise.kind === 'fork' ? exercise.choices.find(({ id }) => id === answer)?.part : answer;
  const [pick] = picks;
  const { key } = exercise;
  const [mine, best] = [partOf(pick), partOf(key.answer)];
  const isWrong = pick !== key.answer && !key.accepted.some(({ answer }) => answer === pick);
  // Another answer about the best one's part: that part is neither right nor wrong by itself, and
  // the learner's mark takes the place of the best one's.
  const isShared = pick !== key.answer && mine === best;
  return {
    ...(isAnswered && best !== undefined ? { [best]: 'right' } : {}),
    ...(mine !== undefined && !(isAnswered && pick === key.answer)
      ? { [mine]: isAnswered && isWrong && !isShared ? 'wrong' : 'selected' }
      : {}),
  };
}

type EstimateKey = Extract<Exercise, { kind: 'estimate' }>['key'];

/** How an estimate misses its range; undefined when it doesn't. */
const missOf = ({ low, high }: EstimateKey, number: number) =>
  number < low ? 'Too low' : number > high ? 'Too high' : undefined;

export function exerciseFeedback(episode: Episode, given: Given, content: Content): Feedback {
  const { exercise } = episode;
  const plain = { contested: undefined, marks: undefined, sources: [], checked: undefined };
  switch (exercise.kind) {
    case 'fork':
    case 'flaw': {
      const { key } = exercise;
      const diagram = diagramOf(episode, content)?.diagram;
      const nameOf = (id: string) =>
        exercise.kind === 'fork'
          ? (exercise.choices.find((choice) => choice.id === id)?.text ?? '')
          : diagram
            ? partName(diagram, id)
            : '';
      const asked = {
        key,
        nameOf,
        said: 'You chose',
        ...(exercise.kind === 'fork' ? { reasons: exercise.reasons } : {}),
      };
      return {
        ...plain,
        result: gradePick(key, given),
        contested: key.contested?.why,
        groups: pickGroups(asked, given),
      };
    }
    case 'estimate': {
      const { key, unit } = exercise;
      const number = numberFrom(given.number ?? '', unit) ?? NaN;
      const miss = missOf(key, number);
      const result: Result = number >= key.low && number <= key.high ? 'right' : 'wrong';
      const range =
        key.low === key.high
          ? inUnit(key.low, unit)
          : `${written(key.low)} to ${inUnit(key.high, unit)}`;
      return {
        ...plain,
        result,
        groups: [
          {
            rows: [
              {
                label: 'You said',
                text: inUnit(number, unit),
                sign: result,
                ...(miss === undefined ? {} : { detail: miss }),
              },
              { label: 'What counts as right', text: range },
            ],
          },
          { rows: [{ label: 'Why', text: key.why }] },
        ],
      };
    }
    case 'outage': {
      const key = { ...exercise.key, accepted: [] };
      const nameOf = (id: string) =>
        exercise.choices.find((choice) => choice.id === id)?.text ?? '';
      return {
        ...plain,
        result: gradePick(key, given),
        groups: pickGroups({ key, nameOf, said: 'You said' }, given),
        sources: sourcesOf([{ source: exercise.postmortem, for: 'the outage' }], content),
        sourcesTitle: 'The real report',
      };
    }
  }
}

type Step = Extract<Part, { is: 'step' }>;

const stepAt = ({ ladder, step }: Step) =>
  found(ladder.steps[step - 1], `step ${step} in the ladder of decision ${ladder.decision}`);

export function stepQuestion(part: Step): Question {
  const { ladder, decision, step } = part;
  return {
    // A step may be larger than the company is by now, so it is always asked as a what-if.
    about: `The review asks: and what if…? · Step ${step} of ${ladder.steps.length}`,
    heading: decision.question,
    scenes: [{ text: ladder.setting }],
    soFar: ladder.steps.slice(0, step - 1).map(({ change, best }) => ({
      change,
      best: optionNames(decision)(best),
    })),
    fact: { label: step === 1 ? 'To begin with' : 'What if', text: stepAt(part).change },
    label: 'Which fits best?',
    items: decision.options.map(named),
    lettered: true,
    picks: 1,
    asksCost: false,
  };
}

export function stepFeedback(part: Step, given: Given, content: Content): Feedback {
  const { ladder, decision } = part;
  const { best, why, youPay, contested } = stepAt(part);
  const key = { answer: best, why, cost: youPay, accepted: [] };
  const graded = gradePick(key, given);
  // The content says that experts split here, not which other option they take.
  const result = graded === 'wrong' && contested ? 'partial' : graded;
  const [answer, ...others] = pickGroups(
    {
      key,
      nameOf: optionNames(decision),
      said: 'You chose',
      aboutWrong: (pick) => [
        { label: 'When it would win', text: optionOf(decision, pick).winsWhen },
      ],
    },
    given,
  );
  return {
    result,
    contested: contested?.why,
    groups: [{ rows: (answer?.rows ?? []).map((row) => ({ ...row, sign: result })) }, ...others],
    marks: undefined,
    sources: sourcesOf(ladder.sources, content),
    checked: decision.checked,
  };
}

/** Whether an answer kept from before still answers what is asked now: content can change. */
export function stillFits(question: Question, given: Given, parts: readonly string[]): boolean {
  const known = question.items.length > 0 ? question.items.map(({ id }) => id) : parts;
  const reasons = question.reasons?.map(({ id }) => id) ?? [];
  return (
    missingFrom(question, given) === undefined &&
    given.picks.every((pick) => known.includes(pick)) &&
    (given.reason === undefined || reasons.includes(given.reason))
  );
}
