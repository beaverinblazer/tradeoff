// What a version is called, for people: made from git by the build, with no step by hand.
import { execFileSync } from 'node:child_process';

const written = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

/**
 * "412 · 23 December 2026": how many commits led to the one checked out in `folder`, which only
 * rises, and that commit's date. Without the whole history there is no right number, so it says that.
 */
export function nameFrom(folder: string): string {
  const git = (...args: string[]) =>
    execFileSync('git', args, {
      cwd: folder,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  try {
    // A copy without git may lie inside another repository, whose commits are not its own.
    git('ls-files', '--error-unmatch', 'package.json');
    const date = written(git('log', '-1', '--format=%cs'));
    const isWhole = git('rev-parse', '--is-shallow-repository') === 'false';
    return `${isWhole ? git('rev-list', '--count', 'HEAD') : 'without a number'} · ${date}`;
  } catch {
    return 'without a number';
  }
}
