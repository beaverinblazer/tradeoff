import type { ComponentChildren } from 'preact';
import { Meter } from '../look/Meter.tsx';

interface ShareRowProps {
  label: string;
  share?: number | undefined;
  children: ComponentChildren;
}

/** One number with its name, and its share as a bar. */
export function ShareRow({ label, share, children }: ShareRowProps) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        <span>{children}</span>
        {share !== undefined && <Meter percent={share} />}
      </dd>
    </div>
  );
}
