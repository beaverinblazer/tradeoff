// One line on Today at the address Tradeoff had before: where it lives now, and how progress comes along.
import { useState } from 'preact/hooks';
import { HOME, isOldHome } from '../home.ts';
import { changeMemo, readMemo } from '../sessions/memo.ts';

export function NewHome() {
  const [isShown, setIsShown] = useState(
    () => isOldHome(location.hostname) && !readMemo().knowsHome,
  );
  if (!isShown) return null;
  return (
    <div class="new-home">
      <p>
        Tradeoff’s home is now <a href={HOME}>{HOME.slice(0, -1)}</a>. To bring your progress along,{' '}
        <a href="#/backup">export it here</a> and <a href={`${HOME}#/backup`}>import it there</a>.
      </p>
      <button
        type="button"
        class="button plain"
        onClick={() => {
          changeMemo({ knowsHome: true });
          setIsShown(false);
          // The button goes away, so the keyboard goes on from the start of the screen.
          document.querySelector('main')?.focus();
        }}
      >
        Hide this
      </button>
    </div>
  );
}
