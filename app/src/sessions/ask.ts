// Ask why: an answered card with its context, to talk about in the chat. Nothing comes back.
import type { Scenario } from '@tradeoff/content/schema';
import { type Row, RESULT_WORDS, feedbackOf } from '../cards/feedback.ts';
import type { Given } from '../cards/grade.ts';
import type { Library } from '../cards/library.ts';
import { questionOf } from '../cards/question.ts';

const rowText = ({ label, text, detail, isYours }: Row) =>
  `${label}: ${text}${detail === undefined ? '' : ` (${detail})`}${isYours ? ' [my pick]' : ''}`;

export function askPrompt(scenario: Scenario, given: Given, library: Library): string {
  const { heading, scenes, fact, items } = questionOf(scenario, library);
  const { result, contested, groups, sources } = feedbackOf(scenario, given, library);
  return [
    'I have just answered a card in Tradeoff, a course on choosing between system designs, and I want to understand it. Everything on the card is below.',
    '# The case',
    ...scenes.map(({ title, text }) => (title === undefined ? text : `${title}: ${text}`)),
    ...(fact ? [`${fact.label}: ${fact.text}`] : []),
    `The question: ${heading}`,
    `The answers to choose from: ${items.map(({ text }) => text).join('; ')}.`,
    `# What the card said: ${RESULT_WORDS[result].toLowerCase()}`,
    ...groups.flatMap(({ title, rows }) => [
      ...(title === undefined ? [] : [title]),
      ...rows.map(rowText),
    ]),
    ...(contested === undefined ? [] : [`Experts split on this one: ${contested}`]),
    `It rests on: ${sources.map(({ title, url }) => `${title}, ${url}`).join('; ')}`,
    '# What I want',
    'Ask me first what is unclear to me. Then explain with this case’s own facts, in a few sentences at a time. Say so if you think the card is wrong, and why. Where the answer depends on something, name the condition. Don’t agree with me only because I insist.',
  ].join('\n');
}
