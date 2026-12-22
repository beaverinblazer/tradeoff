// The sign of a result: a tick, a half circle or a cross, so it never rests on colour alone.
import type { Result } from '../schedule/history.ts';
import { RESULT_WORDS } from './feedback.ts';

const SIGNS: Readonly<Record<Result, string>> = {
  right: 'M6 10.5l2.8 2.8L14.2 7',
  partial: 'M10 5.5a4.5 4.5 0 0 1 0 9z',
  wrong: 'M6.8 6.8l6.4 6.4M13.2 6.8l-6.4 6.4',
};

/** `spoken` is for a sign with no words next to it. */
export function Sign({ result, spoken = false }: { result: Result; spoken?: boolean }) {
  return (
    <>
      <svg class="sign" data-sign={result} viewBox="0 0 20 20" aria-hidden="true">
        <circle cx="10" cy="10" r="9" />
        <path d={SIGNS[result]} />
      </svg>
      {spoken && <span class="unseen">{RESULT_WORDS[result]}: </span>}
    </>
  );
}
