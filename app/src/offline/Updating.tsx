// The updating screen: over the whole app while a new version comes, at the opening only.
import { render } from 'preact';
import { Scales } from '../look/Scales.tsx';
import type { Cover } from './updates.ts';
import './updating.css';

const Updating = ({ name }: { name: string | undefined }) => (
  <div
    class="updating"
    role="dialog"
    aria-modal="true"
    aria-labelledby="updating"
    aria-describedby="updating-about"
    tabIndex={-1}
  >
    <Scales />
    <h1 id="updating">Updating Tradeoff…</h1>
    {/* It may come later than the screen, and is then read out by itself. */}
    <p role="status">{name !== undefined && `Version ${name}`}</p>
    <p id="updating-about">Your progress stays as it is.</p>
  </div>
);

/** Puts the screen over `app`, which nobody can use meanwhile. */
export function coverApp(app: HTMLElement): Cover {
  const before = document.activeElement;
  const box = document.createElement('div');
  document.body.append(box);
  const show = (name?: string) => {
    render(<Updating name={name} />, box);
  };
  show();
  app.inert = true;
  // So that a screen reader says it.
  box.querySelector<HTMLElement>('.updating')?.focus();
  return {
    name: show,
    end() {
      render(null, box);
      box.remove();
      app.inert = false;
      if (before instanceof HTMLElement) before.focus();
    },
  };
}
