// The content lies outside the app's folder, which the dev server alone watches: without this a new
// diagram file shows in the preview only after a restart.
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';

export const watchContent: Plugin = {
  name: 'watch-content',
  apply: 'serve',
  configureServer(server) {
    server.watcher.add(fileURLToPath(new URL('../../content/diagrams', import.meta.url)));
  },
};
