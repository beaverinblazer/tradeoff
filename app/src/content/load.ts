import { type Content, readContent } from './content.ts';

/** The course; undefined while content/ is empty. The one place the app gets it from. */
export async function loadContent(): Promise<Content | undefined> {
  const { files } = await import('./files.ts');
  return readContent(files);
}
