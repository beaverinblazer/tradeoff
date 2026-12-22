// How long a card or an episode takes: the words the learner reads before and after answering, and a
// little time to think. An estimate; its numbers are in schedule/rules.ts.
import type { Episode, Scenario } from '@tradeoff/content/schema';
import type { Content } from '../content/content.ts';
import {
  type Part,
  exerciseFeedback,
  exerciseQuestion,
  partsOf,
  stepFeedback,
  stepQuestion,
} from '../episode/parts.ts';
import type { Times } from '../schedule/deck.ts';
import {
  DIAGRAM_SECONDS,
  RECKON_SECONDS,
  THINK_SECONDS,
  TYPICAL,
  WORDS_A_MINUTE,
} from '../schedule/rules.ts';
import { type Feedback, feedbackOf } from './feedback.ts';
import type { Given } from './grade.ts';
import type { Library } from './library.ts';
import { type Question, questionOf } from './question.ts';

/** What stands between spaces and has a letter or a digit in it. */
export const wordsIn = (text: string): number =>
  text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;

/**
 * The words of a question and of what follows its answer. A text that comes back, such as the answer
 * the learner has just chosen, is not read again; what is folded, and the sources, are not counted.
 */
export function wordsOf(question: Question, feedback: Feedback): number {
  const { heading, scenes, soFar = [], fact, label, items, reasons = [] } = question;
  const asked = [
    heading,
    ...scenes.flatMap(({ title = '', text }) => [title, text]),
    ...soFar.flatMap(({ change, best }) => [change, best]),
    ...(fact ? [fact.label, fact.text] : []),
    label,
    ...[...items, ...reasons].map(({ text }) => text),
  ];
  const isRead = (text: string) =>
    [...items, ...reasons].some((item) => text === item.text || text.endsWith(`. ${item.text}`));
  const told = feedback.groups
    .filter(({ isFolded = false }) => !isFolded)
    .flatMap(({ title = '', rows }) => [
      title,
      ...rows.flatMap(({ label: name, text, detail = '' }) => [
        name,
        isRead(text) ? '' : text,
        detail,
      ]),
    ]);
  return [...asked, feedback.contested ?? '', ...told].reduce((sum, one) => sum + wordsIn(one), 0);
}

const secondsToRead = (words: number) => (60 * words) / WORDS_A_MINUTE;

/** Each thing a question asks for is thought about. */
const secondsToThink = ({ picks, reasons, asksCost, asksNumber }: Question) =>
  asksNumber ? RECKON_SECONDS : THINK_SECONDS * (picks + (reasons ? 1 : 0) + (asksCost ? 1 : 0));

const secondsOf = (question: Question, feedback: Feedback) =>
  secondsToRead(wordsOf(question, feedback)) + secondsToThink(question);

/** The best answer to a card. A wrong one is told a little more, which is not foreseen. */
function bestOf(scenario: Scenario): Given {
  if (scenario.card === 'ask') {
    const byWorth = [...scenario.questions].sort((a, b) => b.worth - a.worth);
    return { picks: byWorth.slice(0, 2).map(({ id }) => id) };
  }
  const picks = [scenario.key.answer];
  if (scenario.card === 'fork') return { picks, reason: scenario.key.reason };
  return scenario.card === 'messy' ? { picks, cost: '' } : { picks };
}

export const cardSeconds = (
  scenario: Scenario,
  library: Library,
  given: Given = bestOf(scenario),
): number => secondsOf(questionOf(scenario, library), feedbackOf(scenario, given, library));

function partSeconds(part: Part, episode: Episode, content: Content): number {
  switch (part.is) {
    case 'exercise': {
      const { exercise, title, story, diagram } = episode;
      const given: Given =
        exercise.kind === 'estimate'
          ? { picks: [], number: String(exercise.key.low) }
          : {
              picks: [exercise.key.answer],
              ...(exercise.kind === 'fork' ? { reason: exercise.key.reason } : {}),
            };
      return (
        secondsToRead(wordsIn(title) + wordsIn(story)) +
        (diagram ? DIAGRAM_SECONDS : 0) +
        secondsOf(exerciseQuestion(episode), exerciseFeedback(episode, given, content))
      );
    }
    case 'step': {
      const best = part.ladder.steps[part.step - 1]?.best ?? '';
      return secondsOf(stepQuestion(part), stepFeedback(part, { picks: [best] }, content));
    }
    case 'notes':
      return secondsToRead(
        part.notes.reduce((sum, { title, text }) => sum + wordsIn(title) + wordsIn(text), 0),
      );
  }
}

export const episodeSeconds = (episode: Episode, content: Content): number =>
  partsOf(episode, content).reduce((sum, part) => sum + partSeconds(part, episode, content), 0);

/** Each item's time by its id, worked out when it is first asked for; a typical one for what is gone. */
export function timesOf(content: Content): Times {
  const once = <T extends { id: string }>(items: readonly T[], work: (item: T) => number) => {
    const byId = new Map(items.map((item) => [item.id, item]));
    const known = new Map<string, number>();
    return (id: string) => {
      const item = byId.get(id);
      if (item && !known.has(id)) known.set(id, Math.round(work(item)));
      return known.get(id);
    };
  };
  const card = once(content.scenarios, (scenario) => cardSeconds(scenario, content));
  const episode = once(content.episodes, (one) => episodeSeconds(one, content));
  return {
    card: ({ scenario, card: kind }) =>
      (kind === 'defend' ? undefined : card(scenario)) ?? TYPICAL[kind],
    episode: (id) => episode(id) ?? TYPICAL.episode,
  };
}
