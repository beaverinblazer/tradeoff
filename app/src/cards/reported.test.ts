// @vitest-environment node
import { expect, it } from 'vitest';
import { readContent } from '../content/content.ts';
import { files } from '../content/files.ts';
import { letterOn } from '../report/report.ts';
import { cards, library } from './fixture.ts';
import { reportedCard } from './reported.ts';

it('a report on a card in a test has its opening words and never its id', () => {
  for (const scenario of cards) {
    const { subject, text } = letterOn(reportedCard(scenario, library, true), 'dev');
    expect(subject).toBe('Tradeoff: test card');
    expect(text, scenario.id).toMatch(/^About: test card, “\S.+”$/m);
    expect(text).not.toContain(scenario.id);
  }
});

it('the opening words of each question in the course’s two tests are those of no other card', () => {
  const content = readContent(files);
  if (!content) return;
  const { weekZero, final } = content.course.tests;
  const words = content.scenarios.map((scenario) => ({
    id: scenario.id,
    text: letterOn(reportedCard(scenario, content, true), 'dev').text,
  }));
  for (const id of new Set([...weekZero, ...final])) {
    const own = words.find((one) => one.id === id)?.text;
    expect(words.filter(({ text }) => text === own).map((one) => one.id)).toEqual([id]);
  }
});
