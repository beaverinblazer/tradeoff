import { act, cleanup, render, screen } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Sources } from '../cards/FeedbackView.tsx';
import { DecisionsView } from '../decisions/Decisions.tsx';
import { course, learnerAfter } from '../decisions/fixture.ts';
import { HandOff } from '../sessions/HandOff.tsx';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const text = () => document.body.textContent;
const setOnline = (isOnline: boolean) =>
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(isOnline);

const source = { id: 'a', title: 'A paper', url: 'https://example.test/' } as const;

describe('without a network', () => {
  it('sources say that they need one, stay links, and stop saying it once it is back', () => {
    setOnline(false);
    render(<Sources sources={[source as never]} checked={undefined} />);
    expect(text()).toContain('You are offline. These pages open once you have a connection.');
    expect(screen.getByRole('link').getAttribute('href')).toBe(source.url);
    setOnline(true);
    void act(() => {
      dispatchEvent(new Event('online'));
    });
    expect(text()).not.toContain('offline');
  });

  it('the sources on a decision’s page say it too', () => {
    setOnline(false);
    const { history, day } = learnerAfter(4);
    render(<DecisionsView content={course} history={history} today={day} detail="1" />);
    expect(text()).toContain('These pages open once you have a connection.');
  });

  it('the way into the chat says it, as soon as the network goes', () => {
    render(<HandOff prompt="p" start="Start" chat="claude" onChat={() => undefined} />);
    expect(text()).not.toContain('offline');
    setOnline(false);
    void act(() => {
      dispatchEvent(new Event('offline'));
    });
    expect(text()).toContain('You are offline. Claude needs a connection.');
  });
});
