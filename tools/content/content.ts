// Reads content files into typed items. Pure: what is on disk comes from load.ts.
import { Course, type ItemOf, KINDS, type Kind, type Schema } from '../../content/schema/index.ts';

/** A file under content/, its path relative to it. */
export interface ContentFile {
  path: string;
  text: string;
}

/** One reason content must not ship: the file, the place in it, and why. */
export interface Problem {
  file: string;
  at?: string;
  reason: string;
}

export interface Item<T> {
  file: string;
  value: T;
}

export type Items = { [K in Kind]: Item<ItemOf<K>>[] };

export interface Content {
  course: Item<Course>;
  items: Items;
}

/** A rule between files: what is wrong with content whose every file is right by itself. */
export type Rule = (content: Content, today: string) => Problem[];

const COURSE = 'course.json';

/** A path in an item, as people write it: key.runs[1]. */
export const placeOf = (path: readonly PropertyKey[]): string =>
  path
    .map((key) => (typeof key === 'number' ? `[${key}]` : `.${String(key)}`))
    .join('')
    .replace(/^\./, '');

export const problem = (file: string, at: string, reason: string): Problem =>
  at === '' ? { file, reason } : { file, at, reason };

function read<T>(file: ContentFile, schema: Schema<T>): { value: T } | { problems: Problem[] } {
  let json: unknown;
  try {
    json = JSON.parse(file.text);
  } catch (error) {
    return { problems: [problem(file.path, '', `is not valid JSON: ${(error as Error).message}`)] };
  }
  const result = schema.safeParse(json);
  if (result.success) return { value: result.data };
  return {
    problems: result.error.issues.map((issue) =>
      problem(file.path, placeOf(issue.path), issue.message),
    ),
  };
}

/** Why a file's name does not fit its item: 13-any-words for decision 13, else the item's id. */
function nameProblem(
  name: string,
  value: { id: string } | { number: number } | { decision: number },
) {
  if ('id' in value) {
    return name === value.id ? undefined : `must be named ${value.id}.json, after its id`;
  }
  const number = 'number' in value ? value.number : value.decision;
  const start = String(number).padStart(2, '0');
  return new RegExp(`^${start}(-[a-z0-9]+)+$`).test(name)
    ? undefined
    : `must be named ${start}-some-words.json, after its decision's number`;
}

const inFolder = /^([^/]+)\/([^/]+)\.json$/;

/** Every file read by its schema: the content, or why it can't be read. */
export function readContent(files: readonly ContentFile[]): Content | { problems: Problem[] } {
  const problems: Problem[] = [];

  const folder = <K extends Kind>(kind: K): Item<ItemOf<K>>[] =>
    files.flatMap((file) => {
      const [, inside, name = ''] = inFolder.exec(file.path) ?? [];
      if (inside !== kind) return [];
      // TypeScript can't follow the link from a folder's name to its schema.
      const result = read(file, KINDS[kind] as unknown as Schema<ItemOf<K>>);
      if ('problems' in result) {
        problems.push(...result.problems);
        return [];
      }
      const wrongName = nameProblem(name, result.value);
      if (wrongName !== undefined) problems.push(problem(file.path, '', wrongName));
      return [{ file: file.path, value: result.value }];
    });

  const items: Items = {
    decisions: folder('decisions'),
    notes: folder('notes'),
    scenarios: folder('scenarios'),
    ladders: folder('ladders'),
    episodes: folder('episodes'),
    diagrams: folder('diagrams'),
    sessions: folder('sessions'),
    sources: folder('sources'),
  };

  for (const { path } of files) {
    const [, inside = ''] = inFolder.exec(path) ?? [];
    if (path !== COURSE && !Object.hasOwn(KINDS, inside)) {
      problems.push(problem(path, '', 'is not a content file: see content/README.md'));
    }
  }

  const courseFile = files.find((file) => file.path === COURSE);
  if (!courseFile) {
    problems.push(problem(COURSE, '', 'is missing: it holds the units'));
    return { problems };
  }
  const course = read(courseFile, Course);
  if ('problems' in course) return { problems: [...course.problems, ...problems] };
  if (problems.length > 0) return { problems };
  return { course: { file: COURSE, value: course.value }, items };
}
