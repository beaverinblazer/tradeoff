// @vitest-environment node
import { readFileSync, readdirSync } from 'node:fs';
import { KINDS } from '@tradeoff/content/schema';
import { describe, expect, it } from 'vitest';
import { contentProblems } from '../../../tools/content/check.ts';
import { library } from '../cards/fixture.ts';
import { questionOf } from '../cards/question.ts';
import { deckOf } from '../schedule/deck.ts';
import { readContent } from './content.ts';
import { FIXTURE_DAY, fixtureContent, fixtureFiles } from './fixture.ts';
import { loadFiles } from './files.ts';
import { loadContent } from './load.ts';

describe('reading the course', () => {
  it('reads every kind of item with its schema, defaults filled in', () => {
    const content = fixtureContent();
    for (const kind of Object.keys(KINDS) as (keyof typeof KINDS)[]) {
      const inFiles = Object.keys(fixtureFiles).filter((path) => path.startsWith(`${kind}/`));
      expect(inFiles.length, kind).toBeGreaterThan(0);
      expect(content[kind], kind).toHaveLength(inFiles.length);
    }
    expect(content.episodes.find(({ id }) => id === 'fixture-short')?.notes).toEqual([]);
  });

  it('refuses a file that its schema refuses, and names it', () => {
    const files = { ...fixtureFiles, 'notes/fixture-log.json': { id: 'fixture-log' } };
    expect(() => readContent(files)).toThrow(/content\/notes\/fixture-log\.json/);
  });

  it('refuses content without its course.json', () => {
    const { 'course.json': course, ...files } = fixtureFiles;
    expect(course).toBeDefined();
    expect(() => readContent(files)).toThrow(/content\/course\.json/);
  });

  it('no files is no course yet, not a fault', () => {
    expect(readContent({})).toBeUndefined();
  });

  it('is what the scheduler and the cards take, as it is', () => {
    const content = fixtureContent();
    expect(deckOf(content).episodes).toHaveLength(content.episodes.length);
    for (const card of content.scenarios) expect(questionOf(card, content).heading).toBeTruthy();
    expect(content.domains).toEqual(expect.arrayContaining([...library.domains]));
  });

  // It opens every file of the course, which on a busy machine takes longer than the usual limit.
  it('holds every file of content/, however few there are', { timeout: 60_000 }, async () => {
    const root = new URL('../../../content/', import.meta.url);
    const names = readdirSync(root, { recursive: true, encoding: 'utf8' }).filter(
      (name) => /^(course|[a-z]+\/[^/]+)\.json$/.test(name) && !name.startsWith('node_modules'),
    );
    const files = await loadFiles();
    expect(Object.keys(files).sort()).toEqual(names.sort());
    for (const name of names) {
      expect(files[name]).toEqual(JSON.parse(readFileSync(new URL(name, root), 'utf8')));
    }
    expect((await loadContent()) === undefined).toBe(names.length === 0);
  });
});

describe('the made-up course', () => {
  it('passes the content check, so what works with it works with real content', () => {
    const files = Object.entries(fixtureFiles).map(([path, item]) => ({
      path,
      text: JSON.stringify(item),
    }));
    expect(contentProblems(files, FIXTURE_DAY)).toEqual([]);
  });

  it('says of every text that it is made up, so that none can pass for content in a build', () => {
    for (const [path, item] of Object.entries(fixtureFiles)) {
      expect(JSON.stringify(item), path).toContain('FIXTURE');
    }
  });
});
