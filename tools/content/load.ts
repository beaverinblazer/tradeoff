// The content files on disk.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, sep } from 'node:path';
import type { ContentFile } from './content.ts';

/** What else content/ holds: the package itself. Anything not named here must be content. */
const NOT_CONTENT = /^(schema|node_modules)\/|^(package\.json|tsconfig\.json|README\.md)$/;
/** The file macOS leaves in any folder it shows; git ignores it too. */
const FINDER = /(^|\/)\.DS_Store$/;

export const loadContent = (dir: string): ContentFile[] =>
  readdirSync(dir, { encoding: 'utf8' })
    .filter((name) => !NOT_CONTENT.test(`${name}/`))
    .flatMap((name) =>
      statSync(join(dir, name)).isDirectory()
        ? readdirSync(join(dir, name), { recursive: true, encoding: 'utf8' }).map((f) =>
            join(name, f),
          )
        : [name],
    )
    .filter((path) => statSync(join(dir, path)).isFile())
    .map((path) => path.split(sep).join('/'))
    .filter((path) => !NOT_CONTENT.test(path) && !FINDER.test(path))
    .sort()
    .map((path) => ({ path, text: readFileSync(join(dir, path), 'utf8') }));
