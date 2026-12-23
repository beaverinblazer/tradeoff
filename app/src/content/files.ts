// The content files, in chunks of their own. They are three, as Google reads no more than the first
// 2 MB of a file: with one for the whole course it would list a page that says that nothing loaded.
const ROOT = '../../../content/';

/** What each file holds, by its path under content/. Nothing in it is checked yet. */
export async function loadFiles(): Promise<Readonly<Record<string, unknown>>> {
  const parts = await Promise.all([
    import('./course.ts'),
    import('./scenarios-a.ts'),
    import('./scenarios-m.ts'),
  ]);
  return Object.fromEntries(
    parts
      .flatMap((part) => Object.entries(part.default))
      .map(([path, item]) => [path.replace(ROOT, ''), item]),
  );
}
