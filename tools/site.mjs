// What a build must hold to be published: its pages are there, and the device test page is the
// committed file, byte for byte.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const DEVICE_TEST = 'device-test/index.html';

/** Why `site` (a built app) must not be published, as lines; none for a good one. */
export function siteProblems(site, publicDir) {
  const problems = [];
  for (const file of ['index.html', DEVICE_TEST]) {
    if (!existsSync(join(site, file))) problems.push(`missing: ${file}`);
  }
  if (existsSync(join(site, DEVICE_TEST))) {
    const built = readFileSync(join(site, DEVICE_TEST));
    const source = readFileSync(join(publicDir, DEVICE_TEST));
    if (!built.equals(source)) problems.push(`${DEVICE_TEST} differs from app/public`);
  }
  return problems;
}
