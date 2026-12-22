import { sessionPrompt } from '../../../app/src/sessions/prompt.ts';
import { MAX_PROMPT } from '../../../content/schema/index.ts';
import { type Rule, problem } from '../content.ts';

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
            'case',
            `the whole prompt has ${length} characters; at most ${MAX_PROMPT} fit`,
          ),
        ];
  });
};
