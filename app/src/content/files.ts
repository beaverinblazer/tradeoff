// The content files, in a chunk of their own: only load.ts imports this, once the shell is drawn.
const ROOT = '../../../content/';

const found = {
  ...import.meta.glob('../../../content/course.json', { eager: true, import: 'default' }),
  ...import.meta.glob('../../../content/*/*.json', { eager: true, import: 'default' }),
};

/** What each file holds, by its path under content/. Nothing in it is checked yet. */
export const files: Readonly<Record<string, unknown>> = Object.fromEntries(
  Object.entries(found).map(([path, item]) => [path.replace(ROOT, ''), item]),
);
