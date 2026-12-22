import { questionOf } from '../../../app/src/cards/question.ts';
import { askPrompt } from '../../../app/src/sessions/ask.ts';
import { canDefend, defendPrompt } from '../../../app/src/sessions/defend.ts';
import { sessionPrompt } from '../../../app/src/sessions/prompt.ts';
import { MAX_PROMPT, type Scenario } from '../../../content/schema/index.ts';
import { type Content, type Rule, problem } from '../content.ts';
import { references } from './references.ts';

/** A session's whole prompt, as the app puts it together, fits a chat app's link. */
export const prompts: Rule = ({ items }) => {
  const decisions = items.decisions.map(({ value }) => value);
  return items.sessions.flatMap(({ file, value }) => {
    const { length } = sessionPrompt(value, decisions);
    return length <= MAX_PROMPT
      ? []
      : [
          problem(
            file,
            value.pitches.length > 0 ? 'pitches' : 'case',
            `the whole prompt has ${length} characters; at most ${MAX_PROMPT} fit`,
          ),
        ];
  });
};

const libraryOf = ({ course, items }: Content) => ({
  domains: course.value.domains,
  decisions: items.decisions.map(({ value }) => value),
  notes: items.notes.map(({ value }) => value),
  sources: items.sources.map(({ value }) => value),
});

/** The longest cost that fits the card's box. */
const COST = 'x'.repeat(140);

/** The length of the longest prompt a card can give, whatever was picked on it. */
function longest(scenario: Scenario, library: ReturnType<typeof libraryOf>): number {
  const { items, reasons, picks } = questionOf(scenario, library);
  const ids = items.map(({ id }) => id);
  const answers =
    picks === 2
      ? ids.flatMap((one, i) => ids.slice(i + 1).map((other) => [one, other]))
      : ids.map((id) => [id]);
  const lengths = answers.flatMap((given) =>
    (reasons ?? [undefined]).flatMap((reason) => {
      const more = { reason: reason?.id, cost: COST };
      const [option = ''] = given;
      return [
        askPrompt(scenario, { picks: given, ...more }, library).length,
        canDefend(scenario) ? defendPrompt(scenario, { option, ...more }, library).length : 0,
      ];
    }),
  );
  return Math.max(...lengths);
}

/** So do a card's prompts for Defend and Ask why. */
export const cardPrompts: Rule = (content, today) => {
  // A card is put together from what it names, so that has to be there first.
  if (references(content, today).length > 0) return [];
  const library = libraryOf(content);
  return content.items.scenarios.flatMap(({ file, value }) => {
    const length = longest(value, library);
    return length <= MAX_PROMPT
      ? []
      : [
          problem(
            file,
            '',
            `its longest prompt for the chat has ${length} characters; at most ${MAX_PROMPT} fit`,
          ),
        ];
  });
};
