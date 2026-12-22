// Fails when app/dist is not fit to publish (run build first).
import { fileURLToPath } from 'node:url';
import { siteProblems } from './site.mjs';

const at = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));
const problems = siteProblems(at('app/dist'), at('app/public'));
for (const problem of problems) console.error(problem);
if (problems.length > 0) process.exitCode = 1;
else console.log('app/dist is fit to publish');
