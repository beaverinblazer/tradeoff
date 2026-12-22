import { cleanup, render, screen, waitFor } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Content } from './content.ts';
import { CourseGate } from './CourseGate.tsx';
import { fixtureContent } from './fixture.ts';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const show = (content: Promise<Content | undefined>) =>
  render(
    <CourseGate content={content} title="Today">
      {({ episodes }) => <p>{episodes.length} episodes</p>}
    </CourseGate>,
  );
const says = (text: RegExp) =>
  waitFor(() => {
    expect(document.body.textContent).toMatch(text);
  });

describe('a screen that needs the course', () => {
  it('has its name while the course is on its way, then gives way to the screen', async () => {
    show(Promise.resolve(fixtureContent()));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Today');
    await says(/^\d+ episodes$/);
  });

  it('says plainly that there is nothing yet when the course is empty', async () => {
    show(Promise.resolve(undefined));
    await says(/nothing to learn here yet/);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('says that it did not load, offers another try, and reports why', async () => {
    const report = vi.fn();
    vi.stubGlobal('reportError', report);
    const fault = new Error('content/notes/a.json can’t be read');
    show(Promise.reject(fault));
    await says(/did not load.*progress is safe/);
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
    expect(report).toHaveBeenCalledWith(fault);
  });
});
