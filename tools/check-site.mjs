// Fails when app/dist is not fit to publish (run build first).
import { fileURLToPath } from 'node:url';
import { siteProblems } from './site.mjs';

const problems = siteProblems(fileURLToPath(new URL('../app/dist', import.meta.url)));
for (const problem of problems) console.error(problem);
if (problems.length > 0) process.exitCode = 1;
else console.log('app/dist is fit to publish');
