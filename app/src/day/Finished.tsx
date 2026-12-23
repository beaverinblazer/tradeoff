// The end of the course, on Today: what was done, how the tests went, and what stays.
import type { Session } from '@tradeoff/content/schema';
import type { ComponentChildren } from 'preact';
import { useMemo } from 'preact/hooks';
import type { Content } from '../content/content.ts';
import { CoffeeLine } from '../feedback/Coffee.tsx';
import { daysLearned } from '../growth/days.ts';
import { Hero } from '../look/Hero.tsx';
import { counted } from '../progress/words.ts';
import { deckOf } from '../schedule/deck.ts';
import { testResults } from '../schedule/figures.ts';
import type { History } from '../schedule/history.ts';
import { AFTER_COURSE_SECONDS } from '../schedule/rules.ts';
import { aboutMinutes } from './day.ts';

interface FinishedProps {
  content: Content;
  history: History;
  /** The AI sessions of the course that are still to come. */
  sessionsLeft: readonly Session[];
  /** What the day still has, with its button: it stands in the card, under what was done. */
  ahead: ComponentChildren;
  /** Or that it is over, and what may be gone on with. */
  over: ComponentChildren;
}

export function Finished({ content, history, sessionsLeft, ahead, over }: FinishedProps) {
  const { final, both } = useMemo(() => testResults(deckOf(content), history), [content, history]);
  const isTested = final.taught.answers + final.controls.answers > 0;
  const isCompared = both.first.taught.answers + both.first.controls.answers > 0;
  const titles = sessionsLeft.map(({ title }) => title).join(' and ');
  const left =
    sessionsLeft.length === 1
      ? `One AI session of the course is left: ${titles}. After that, what`
      : `${sessionsLeft.length} AI sessions of the course are left: ${titles}. After that, what`;
  return (
    <div class="finished">
      <Hero title="You have finished the course">
        <p>
          {counted(content.episodes.length, 'episode')} and{' '}
          {counted(content.decisions.length, 'decision')}, on{' '}
          {counted(daysLearned(history).length, 'day')} of learning. The next drawing on the table
          comes from your own work.
        </p>
        {over && <p>That’s it for today.</p>}
        {ahead}
        {over}
      </Hero>
      {isTested && (
        <section class="panel offer">
          <p>
            {isCompared
              ? 'Your two tests stand side by side, and you can now read their questions with the answers.'
              : 'You can now read the questions of the final test with the answers.'}
          </p>
          <p>
            <a class="button" href="#/test/final">
              {isCompared ? 'See both tests' : 'See the final test'}
            </a>
          </p>
        </section>
      )}
      <p>
        {sessionsLeft.length > 0 ? left : 'What'} stays is small: reviews on the days they are due,{' '}
        {aboutMinutes(AFTER_COURSE_SECONDS)} at most, and once a month an AI session, if you like.
      </p>
      <CoffeeLine />
    </div>
  );
}
