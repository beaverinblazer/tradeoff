// Puts a preview page's screens where feedback and the coffee link are switched on.
import type { ComponentChildren } from 'preact';
import { CoffeeAt } from '../src/feedback/Coffee.tsx';
import { FeedbackTo } from '../src/feedback/Feedback.tsx';
import { sendHere } from './send.ts';

const send = sendHere();

export const Offered = ({ children }: { children: ComponentChildren }) => (
  <FeedbackTo.Provider value={send}>
    <CoffeeAt.Provider value="https://example.com/coffee">{children}</CoffeeAt.Provider>
  </FeedbackTo.Provider>
);
