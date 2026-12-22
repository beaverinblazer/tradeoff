// The end of the course, on Today: what was done, how the tests went, and what stays.
import { useMemo } from 'preact/hooks';
import type { Content } from '../content/content.ts';
import { daysLearned } from '../growth/days.ts';
import { counted } from '../progress/words.ts';
import { deckOf } from '../schedule/deck.ts';
import { testResults } from '../schedule/figures.ts';
import type { History } from '../schedule/history.ts';
import { AFTER_COURSE_SECONDS } from '../schedule/rules.ts';
import { aboutMinutes } from './day.ts';

interface FinishedProps {
  content: Content;
  history: History;
  /** The day still has cards, or a session. */
  hasMore: boolean;
}

export function Finished({ content, history, hasMore }: FinishedProps) {
  const { final, both } = useMemo(() => testResults(deckOf(content), history), [content, history]);
  const isTested = final.taught.answers + final.controls.answers > 0;
  const isCompared = both.first.taught.answers + both.first.controls.answers > 0;
  return (
    <section class="finished">
      <h2>You have finished the course</h2>
      <p>
        {counted(content.episodes.length, 'episode')} and{' '}
        {counted(content.decisions.length, 'decision')}, on{' '}
        {counted(daysLearned(history).length, 'day')} of learning. The next drawing on the table
        comes from your own work.
      </p>
      {isTested && (
        <>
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
        </>
      )}
      <p>
        What stays is small: reviews on the days they are due, {aboutMinutes(AFTER_COURSE_SECONDS)}{' '}
        at most, and once a month an AI session, if you like.
      </p>
      {hasMore && <p>There is still something for today, below.</p>}
    </section>
  );
}
