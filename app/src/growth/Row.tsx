import type { ComponentChildren } from 'preact';

/** A share as a bar. The number stands beside it in words, so a reader is not told it twice. */
const Track = ({ percent }: { percent: number }) => (
  <span class="track" aria-hidden="true">
    <span style={{ width: `${percent}%` }} />
  </span>
);

interface RowProps {
  label: string;
  share?: number | undefined;
  children: ComponentChildren;
}

/** One number with its name, and its share as a bar. */
export function Row({ label, share, children }: RowProps) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        <span>{children}</span>
        {share !== undefined && <Track percent={share} />}
      </dd>
    </div>
  );
}

export const shareOf = (part: number, all: number) => (all === 0 ? 0 : (100 * part) / all);
