// The Markdown files hold no link that leads nowhere, and name no file that is not there.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));

/** Every Markdown file of the repository, new ones too, with its text. */
const pages = new Map(
  execFileSync(
    'git',
    ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', '*.md'],
    { cwd: root, encoding: 'utf8' },
  )
    .split('\0')
    .filter((path) => path !== '' && existsSync(join(root, path)))
    .map((path) => [path, readFileSync(join(root, path), 'utf8')]),
);

const withoutBlocks = (text) => text.replace(/^ *```[^]*?^ *```/gm, '');
const withoutCode = (text) => withoutBlocks(text).replace(/`[^`]*`/g, '');

/** Where the links and pictures of a text lead, those to other sites left out. */
const linksIn = (text) =>
  [...withoutCode(text).matchAll(/\]\(([^)\s]+)\)|(?:src|href)="([^"]+)"/g)]
    .map(([, link, address]) => link ?? address)
    .filter((to) => !/^[a-z]+:/i.test(to));

/** The anchors GitHub gives the headings of a text. */
const anchorsIn = (text) =>
  [...withoutBlocks(text).matchAll(/^#+ (.+)$/gm)].map(([, heading]) =>
    heading
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s_-]/gu, '')
      .replace(/\s/g, '-'),
  );

/** The files a text names between backticks, by their path from the root. */
const filesIn = (text) =>
  [...withoutBlocks(text).matchAll(/`((?:app|content|docs|tools)\/[\w./-]*)`/g)].map(
    ([, path]) => path,
  );

test('the links, anchors and files of a text are found', () => {
  const text =
    '# It’s `new`: a/b\n[a](b.md#c) ![p](p.png) <img src="i.webp"> [web](https://x.test) `[no](code)`\n' +
    '```\n# no\n[no](block)\n```\nSee `tools/links.test.mjs` and `content/<id>.json`.';
  assert.deepEqual(linksIn(text), ['b.md#c', 'p.png', 'i.webp']);
  assert.deepEqual(anchorsIn(text), ['its-new-ab']);
  assert.deepEqual(filesIn(text), ['tools/links.test.mjs']);
});

test('every relative link in the Markdown files leads to a file, and to a heading in it', () => {
  const broken = [...pages].flatMap(([page, text]) =>
    linksIn(text)
      .filter((to) => {
        const [path, anchor] = to.split('#');
        const file = path === '' ? page : join(dirname(page), path);
        if (!existsSync(join(root, file))) return true;
        return anchor !== undefined && !anchorsIn(pages.get(file) ?? '').includes(anchor);
      })
      .map((to) => `${page}: ${to}`),
  );
  assert.deepEqual(broken, []);
  // Otherwise it would look at nothing.
  assert.ok(linksIn(pages.get('README.md')).length > 5);
});

test('every file and folder that the Markdown files name is there', () => {
  const gone = [...pages].flatMap(([page, text]) =>
    filesIn(text)
      // The build is made, not kept.
      .filter((path) => !path.startsWith('app/dist') && !existsSync(join(root, path)))
      .map((path) => `${page}: ${path}`),
  );
  assert.deepEqual(gone, []);
});
