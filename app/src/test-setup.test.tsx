import { render } from '@testing-library/preact';
import { useEffect } from 'preact/hooks';
import { expect, it } from 'vitest';

const seen: string[] = [];
const frame = globalThis.requestAnimationFrame;
globalThis.requestAnimationFrame = (run) => {
  seen.push('waits for a frame');
  return frame(run);
};

function Screen() {
  useEffect(() => {
    seen.push('shown');
    return () => {
      seen.push('cleaned up');
    };
  }, []);
  return null;
}

it('a test may end with its screen still there', () => {
  render(<Screen />);
  expect(seen).toEqual(['shown']);
});

it('when a test is over its screen is gone and cleaned up, and nothing waits for a frame', () => {
  expect(seen).toEqual(['shown', 'cleaned up']);
});
