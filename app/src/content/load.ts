import { type Content, readContent } from './content.ts';
import { loadFiles } from './files.ts';

/** The course; undefined while content/ is empty. The one place the app gets it from. */
export async function loadContent(): Promise<Content | undefined> {
  return readContent(await loadFiles());
}
