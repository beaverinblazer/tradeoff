// @vitest-environment node
import { KINDS } from '@tradeoff/content/schema';
import { expect, it } from 'vitest';

it('the app reads content with the schemas of the content check', () => {
  const source = {
    id: 'fixture-docs',
    title: 'FIXTURE: a page',
    url: 'https://example.com/docs',
    kind: 'docs',
    opened: '2026-12-01',
  };
  expect(KINDS.sources.parse(source)).toEqual(source);
  expect(KINDS.sources.safeParse({ ...source, kind: 'rumour' }).success).toBe(false);
});
