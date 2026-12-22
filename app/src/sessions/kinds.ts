// What the learner is told about each kind of session before it starts.
import type { Session, SessionKind } from '@tradeoff/content/schema';
import { MOCK_REVIEW_SECONDS, SESSION_SECONDS } from '../schedule/rules.ts';

interface Kind {
  name: string;
  /** What happens, in a sentence or two. */
  what: string;
  needs: string;
  /** Set where the learner prepares: the case is then on the screen, under this heading. */
  task?: string;
}

export const SESSION_KINDS: Readonly<Record<SessionKind, Kind>> = {
  'boss-fight': {
    name: 'Boss fight',
    what: 'The chat presents a design with flaws in it and defends it. You question it until you find them.',
    needs: 'Nothing but the chat. Typing and talking both work.',
  },
  'your-design': {
    name: 'Your design',
    what: 'You sketch a design on paper, and the chat reviews it.',
    needs: 'Paper, a pen and a photo of your sketch, which you add in the chat.',
    task: 'What to sketch',
  },
  'teach-back': {
    name: 'Teach-back',
    what: 'You explain in about two minutes, and the chat asks about what was unclear.',
    needs:
      'Your voice, if you can talk where you are: use the chat’s own voice button. Typing works too.',
    task: 'What to explain',
  },
  'challenge-drill': {
    name: 'Challenge drill',
    what: 'The chat pitches a design in a few sentences. You have 90 seconds for your first and best question.',
    needs:
      'Your voice, if you can talk where you are: use the chat’s own voice button. Typing works too.',
  },
  'field-mission': {
    name: 'Field mission',
    what: 'You ask a question at work, then tell the chat what you heard. It helps you read the answer.',
    needs: 'The question you asked, and the answer you got.',
    task: 'What to ask at work',
  },
  'mock-review': {
    name: 'Mock review',
    what: 'A full design review on a problem that is nowhere else in the course. You lead it.',
    needs: 'Paper and a pen may help. Typing and talking both work.',
  },
};

export const CONFIDENTIAL =
  'Describe your work in general terms. Never paste your employer’s documents, and check your company’s rules on using AI chat apps.';

export const minutesOf = ({ kind }: Pick<Session, 'kind'>) =>
  (kind === 'mock-review' ? MOCK_REVIEW_SECONDS : SESSION_SECONDS) / 60;
