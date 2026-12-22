// The course's own diagrams, for their writers to see; a file that can't be drawn says why.
import { Diagram } from '@tradeoff/content/schema';

export type Written = { file: string } & ({ diagram: Diagram } | { problem: string });

function read(file: string, text: string): Written {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch (error) {
    return { file, problem: `is not valid JSON: ${(error as Error).message}` };
  }
  const result = Diagram.safeParse(json);
  if (result.success) return { file, diagram: result.data };
  const issues = result.error.issues.map(({ path, message }) => `${path.join('.')} ${message}`);
  return { file, problem: issues.join('; ') };
}

/** One entry for each file, in the order of their names. */
export const writtenIn = (files: Record<string, string>): Written[] =>
  Object.entries(files)
    .map(([path, text]) => read(path.slice(path.lastIndexOf('/') + 1), text))
    .sort((a, b) => a.file.localeCompare(b.file));
