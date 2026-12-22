// The app's own text is held to the same rule as the content: no job title as its audience.
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { audienceNamed } from './rules/audience.ts';

const app = fileURLToPath(new URL('../../app/', import.meta.url));
const files = globSync(['index.html', 'src/**/*.{ts,tsx}'], { cwd: app }).filter(
  (file) => !/\.test\.tsx?$|fixture\.ts$/.test(file),
);

test('the app’s own text names no job title as its audience', () => {
  assert.ok(files.length > 20);
  for (const file of files) {
    // On one line, as the learner reads it.
    const text = readFileSync(`${app}${file}`, 'utf8').replace(/\s+/g, ' ');
    assert.equal(audienceNamed(text, 'teaches'), undefined, file);
  }
});
