// How much of something is done, as a picture. The numbers always stand beside it in words, so a
// screen reader is told them once.
import type { ComponentChildren } from 'preact';

export const shareOf = (part: number, all: number) => (all === 0 ? 0 : (100 * part) / all);

/** A share as a bar; `isWhole` where all of it is done. */
export const Meter = ({ percent, isWhole = false }: { percent: number; isWhole?: boolean }) => (
  <span class={isWhole ? 'track whole' : 'track'} aria-hidden="true">
    <span style={{ width: `${percent}%` }} />
  </span>
);

const RADIUS = 54;
const ROUND = 2 * Math.PI * RADIUS;

/** A share as a ring, with its number in the middle. */
export function Ring({ percent, children }: { percent: number; children: ComponentChildren }) {
  const drawn = (ROUND * percent) / 100;
  return (
    <div class="ring">
      <svg viewBox="0 0 128 128" aria-hidden="true">
        <circle cx="64" cy="64" r={RADIUS} />
        {percent > 0 && (
          <circle
            class="done"
            cx="64"
            cy="64"
            r={RADIUS}
            stroke-dasharray={`${drawn.toFixed(1)} ${ROUND.toFixed(1)}`}
          />
        )}
      </svg>
      <p>{children}</p>
    </div>
  );
}
