// What stands at the top of a screen: its name, or, where something runs, the way out and how far it is.
import type { ComponentChildren } from 'preact';
import { Icon } from './Icon.tsx';

interface PageHeadProps {
  title: string;
  /** For a screen under another one: where its arrow leads, and that one's name. */
  back?: { href: string; name: string };
  /** At the end of the line. */
  children?: ComponentChildren;
}

export const PageHead = ({ title, back, children }: PageHeadProps) => (
  <header class={back ? 'page-head under' : 'page-head'}>
    {back && (
      <a class="way" href={back.href}>
        <Icon name="back" label={`Back to ${back.name}`} />
      </a>
    )}
    <h1>{title}</h1>
    {children}
  </header>
);

interface RunBarProps {
  /** The screen's name, small; without it the screen has a heading of its own. */
  title?: ComponentChildren;
  /** How far it is; without it there is only the way out. */
  so?: {
    /** What the bar is about. */
    label: string;
    done: number;
    all: number;
    /** The time left, in words. */
    left: string;
  };
}

/** In place of the tabs, where something runs: nothing is lost by leaving. */
export const RunBar = ({ title, so }: RunBarProps) => (
  <header class="bar">
    <a class="way" href="#/today">
      <Icon name="close" label="Back to Today" />
    </a>
    {so && (
      <>
        <progress aria-label={so.label} value={so.done} max={so.all} />
        <p>{so.left}</p>
      </>
    )}
    {title !== undefined && <h1>{title}</h1>}
  </header>
);
