// Fails when app/dist is not fit to publish (run build first).
import { fileURLToPath } from 'node:url';
import { searchProblems } from './search.mjs';
import { siteProblems } from './site.mjs';

const site = fileURLToPath(new URL('../app/dist', import.meta.url));
const problems = [...siteProblems(site), ...searchProblems(site)];
for (const problem of problems) console.error(problem);
if (problems.length > 0) process.exitCode = 1;
else console.log('app/dist is fit to publish');
