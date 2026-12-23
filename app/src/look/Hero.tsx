import type { ComponentChildren } from 'preact';
import { Scales } from './Scales.tsx';

interface HeroProps {
  /** A line over the title. */
  over?: string;
  title: string;
  children?: ComponentChildren;
  /** More for its class, to find it by. */
  kind?: string;
}

/** The one main thing of a screen: a big blue card. */
export const Hero = ({ over, title, children, kind }: HeroProps) => (
  <section class={kind === undefined ? 'hero' : `hero ${kind}`}>
    <div class="top">
      <div>
        {over !== undefined && <p class="over">{over}</p>}
        <h2>{title}</h2>
      </div>
      <Scales />
    </div>
    {children}
  </section>
);
