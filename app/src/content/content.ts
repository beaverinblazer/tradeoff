// The whole course as the app holds it: every item read by its schema.
import { Course, type ItemOf, KINDS, type Kind, type Schema } from '@tradeoff/content/schema';

type Items = { readonly [K in Kind]: readonly ItemOf<K>[] };

/** Fits the scheduler's content and the cards' library as it is. */
export interface Content extends Items {
  course: Course;
  domains: Course['domains'];
}

/** What each content file holds, by its path under content/, before its schema has read it. */
export type Files = Readonly<Record<string, unknown>>;

function read<T>(path: string, schema: Schema<T>, item: unknown): T {
  const result = schema.safeParse(item);
  if (result.success) return result.data;
  throw new Error(`content/${path} can't be read: ${result.error.message}`);
}

/** Undefined when there is no content yet. Throws at the first file that its schema refuses. */
export function readContent(files: Files): Content | undefined {
  const paths = Object.keys(files);
  if (paths.length === 0) return undefined;
  const folder = <K extends Kind>(kind: K): ItemOf<K>[] =>
    paths
      .filter((path) => path.startsWith(`${kind}/`))
      // TypeScript can't follow the link from a folder's name to its schema.
      .map((path) => read(path, KINDS[kind] as unknown as Schema<ItemOf<K>>, files[path]));
  const course = read('course.json', Course, files['course.json']);
  return {
    course,
    domains: course.domains,
    decisions: folder('decisions'),
    notes: folder('notes'),
    scenarios: folder('scenarios'),
    ladders: folder('ladders'),
    episodes: folder('episodes'),
    diagrams: folder('diagrams'),
    sessions: folder('sessions'),
    sources: folder('sources'),
  };
}
