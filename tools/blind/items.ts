// What is put on a sheet for the blind runs: each card and each episode's exercise, as the learner
// sees it, apart from its key.
import { type Question, questionOf } from '../../app/src/cards/question.ts';
import { exerciseQuestion, partName } from '../../app/src/episode/parts.ts';
import { ARROW_WORDS, BOX_WORDS } from '../../app/src/diagram/words.ts';
import { type Diagram, type Episode, type Scenario, partsAt } from '../../content/schema/index.ts';
import type { Content, ContentFile } from '../content/content.ts';

export interface Shown {
  id: string;
  text: string;
}

export interface BlindItem {
  id: string;
  /** What it is, for the writer: "fork, decision 6". */
  about: string;
  /** Items of one subject give each other away, so they are spread over the sheets. */
  subject: string;
  /** Everything above the choices. */
  text: string;
  question: string;
  choices: readonly Shown[];
  /** The choices are a scale, so their order is part of them. */
  isScale: boolean;
  picks: 1 | 2;
  reasons: readonly Shown[] | undefined;
  /** Only where the answer is a number. */
  unit: string | undefined;
  source: { card: Scenario } | { episode: Episode };
}

type Json = Record<string, unknown>;
const isObject = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** The two questions most worth asking: what a run would have to answer. */
const bestTwo = (questions: unknown): unknown[] =>
  (Array.isArray(questions) ? questions.filter(isObject) : [])
    .sort((a, b) => Number(b.worth) - Number(a.worth))
    .slice(0, 2)
    .map(({ id }) => id);

/** A card is written before its runs, so a key may leave them out here: `[]` or no `runs` at all. */
export function withRuns(file: ContentFile): ContentFile {
  if (!/^(scenarios|episodes)\//.test(file.path)) return file;
  let item: unknown;
  try {
    item = JSON.parse(file.text);
  } catch {
    return file; // the reader says what is wrong with it
  }
  const holder = isObject(item) && isObject(item.exercise) ? item.exercise : item;
  if (!isObject(holder) || !isObject(holder.key)) return file;
  if (holder.kind === 'estimate' || holder.kind === 'outage') return file;
  const { key } = holder;
  if (key.runs !== undefined && !(Array.isArray(key.runs) && key.runs.length === 0)) return file;
  const answer = holder.card === 'ask' ? bestTwo(holder.questions) : key.answer;
  key.runs = [answer, answer, answer];
  return { ...file, text: JSON.stringify(item) };
}

/** A drawing in words: its boxes, then its arrows, as they are at a step. */
function drawingOf(diagram: Diagram, step: number): string {
  const parts = new Set(partsAt(diagram, step));
  const boxes = diagram.boxes.filter(({ id }) => parts.has(id));
  const arrows = diagram.arrows.filter(({ id }) => parts.has(id));
  return [
    `A drawing, “${diagram.title}”:`,
    ...boxes.map(({ label, kind }) => `- box: ${label} (${BOX_WORDS[kind]})`),
    ...arrows.map(({ id, kind }) => `- arrow: ${partName(diagram, id)} (${ARROW_WORDS[kind]})`),
  ].join('\n');
}

const textOf = ({ scenes, fact }: Question): string[] => [
  ...scenes.map(({ title, text }) => (title === undefined ? text : `${title}: ${text}`)),
  ...(fact ? [`${fact.label}: ${fact.text}`] : []),
];

const shownIn = (question: Question) => ({
  question: `${question.heading} ${question.label}`,
  picks: question.picks,
  reasons: question.reasons,
  unit: question.asksNumber?.unit,
});

function ofCard(card: Scenario, content: Content): BlindItem {
  const question = questionOf(card, {
    domains: content.course.value.domains,
    decisions: content.items.decisions.map(({ value }) => value),
    notes: content.items.notes.map(({ value }) => value),
    sources: content.items.sources.map(({ value }) => value),
  });
  const subject = card.card === 'note' ? `note ${card.note}` : `decision ${card.decision}`;
  return {
    ...shownIn(question),
    id: card.id,
    about: `${card.card}, ${subject}`,
    subject,
    text: [question.about, ...textOf(question)].join('\n\n'),
    choices: question.items,
    isScale: card.card === 'shift',
    source: { card },
  };
}

function ofEpisode(episode: Episode, content: Content): BlindItem {
  const question = exerciseQuestion(episode);
  const at = episode.diagram;
  const diagram = content.items.diagrams.find(({ value }) => value.id === at?.id)?.value;
  const drawn = diagram && at ? { diagram, step: at.step } : undefined;
  const isFlaw = episode.exercise.kind === 'flaw';
  return {
    ...shownIn(question),
    id: episode.id,
    about: `${episode.exercise.kind}, episode ${episode.unit}.${episode.place}`,
    subject: 'the story',
    text: [
      `${episode.title}\n\n${episode.story}`,
      ...(drawn ? [drawingOf(drawn.diagram, drawn.step)] : []),
      ...textOf(question),
    ].join('\n\n'),
    choices:
      isFlaw && drawn
        ? partsAt(drawn.diagram, drawn.step).map((id) => ({
            id,
            text: partName(drawn.diagram, id),
          }))
        : question.items,
    isScale: false,
    source: { episode },
  };
}

/** Every card and exercise there is. */
export const blindItems = (content: Content): BlindItem[] => [
  ...content.items.scenarios.map(({ value }) => ofCard(value, content)),
  ...content.items.episodes.map(({ value }) => ofEpisode(value, content)),
];
