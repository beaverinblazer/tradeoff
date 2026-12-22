// Runs before every test file: when a test is over, nothing of its screens is left waiting.
import { cleanup } from '@testing-library/preact';
import { options } from 'preact';
import { afterEach } from 'vitest';

let runEffects: (() => void) | undefined;

// Preact runs effects, and the clean-up of an unmounted screen, after the browser's next frame. On a
// busy machine that can be after the file's last test, when the page and its functions are gone.
options.requestAnimationFrame = (run) => {
  runEffects = run;
  setTimeout(run);
};

afterEach(() => {
  cleanup();
  // At once; the timer then finds nothing to do.
  runEffects?.();
});
