// The stand-in for the feedback service, in the dev server: the preview pages send to it, and
// nothing leaves this computer.
import type { Plugin } from 'vite';
import { standIn } from '../src/feedback/stand-in.ts';

export const feedbackStandIn: Plugin = {
  name: 'feedback-stand-in',
  apply: 'serve',
  configureServer({ middlewares }) {
    const { received, answer } = standIn();
    middlewares.use('/preview/service', (request, response) => {
      if (request.method === 'POST') {
        answer(request, response).catch((error: unknown) => {
          response.writeHead(400).end(String(error));
        });
        return;
      }
      response.writeHead(200, { 'Content-Type': 'application/json' });
      response.end(JSON.stringify(received.at(-1) ?? null));
    });
  },
};
