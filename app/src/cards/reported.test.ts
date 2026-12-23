// @vitest-environment node
import { expect, it } from 'vitest';
import { readContent } from '../content/content.ts';
import { loadFiles } from '../content/files.ts';
import { lineOn } from '../feedback/message.ts';
import { cards, library } from './fixture.ts';
import { reportedCard } from './reported.ts';

it('a report on a card in a test has its opening words and never its id', () => {
  for (const scenario of cards) {
    const text = lineOn(reportedCard(scenario, library, true));
    expect(text, scenario.id).toMatch(/^test card, “\S.+”$/);
    expect(text).not.toContain(scenario.id);
  }
});

it('the opening words of each question in the course’s two tests are those of no other card', async () => {
  const content = readContent(await loadFiles());
  if (!content) return;
  const { weekZero, final } = content.course.tests;
  const words = content.scenarios.map((scenario) => ({
    id: scenario.id,
    text: lineOn(reportedCard(scenario, content, true)),
  }));
  for (const id of new Set([...weekZero, ...final])) {
    const own = words.find((one) => one.id === id)?.text;
    expect(words.filter(({ text }) => text === own).map((one) => one.id)).toEqual([id]);
  }
});
