// The days learned in a row, and the last days as circles. A day without learning is a quiet dot: it
// is never named, and a short break ends nothing.
import { streakOf } from '../growth/days.ts';
import { Icon } from '../look/Icon.tsx';
import { counted } from '../progress/words.ts';
import { type LocalDay, addDays } from '../schedule/days.ts';

const BEFORE = 5;

const shortName = (day: LocalDay) =>
  new Date(`${day}T00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' });

export function Week({ days, today }: { days: readonly LocalDay[]; today: LocalDay }) {
  const learned = new Set(days);
  const streak = streakOf(days, today);
  const shown = Array.from({ length: BEFORE + 2 }, (_, i) => addDays(today, i - BEFORE));
  return (
    <section>
      <div class="line">
        <h2>
          {streak > 1
            ? `${counted(streak, 'day')} in a row`
            : `${counted(days.length, 'day')} learned`}
        </h2>
        <p class="aside">A break is fine</p>
      </div>
      <ol class="week">
        {shown.map((day) => {
          const isLearned = learned.has(day);
          const isAhead = day > today;
          return (
            <li
              key={day}
              class={[
                ...(isLearned ? ['learned'] : isAhead ? ['ahead'] : []),
                ...(day === today ? ['now'] : []),
              ].join(' ')}
              // Only what was learned is read out, and where today is.
              {...(isLearned || day === today ? {} : { 'aria-hidden': true })}
            >
              <span>{isLearned && <Icon name="check" size={18} />}</span>
              {day === today ? 'Today' : shortName(day)}
              {isLearned && <span class="unseen">, learned</span>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
