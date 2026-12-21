// The linter's rules, run on small sources through the project's own ESLint config. The text
// stands in for a file the project already has, so the type-aware rules can run.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ESLint } from 'eslint';

const eslint = new ESLint();

async function messages(code) {
  const [result] = await eslint.lintText(code, { filePath: 'app/src/routes.ts' });
  return result.messages;
}

test('the linter refuses any', async () => {
  const found = await messages('export const value: any = JSON.parse("1");\n');
  assert.ok(
    found.some((m) => m.ruleId === '@typescript-eslint/no-explicit-any' && m.severity === 2),
    JSON.stringify(found),
  );
});

test('the linter accepts a typed source', async () => {
  const found = await messages('export const value: unknown = JSON.parse("1");\n');
  assert.deepEqual(found, []);
});
