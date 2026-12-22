// @vitest-environment node
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import config from '../vite.config.ts';
import { watchContent } from './watch.ts';

describe('the preview of diagrams', () => {
  it('a diagram file added while the dev server runs is picked up', () => {
    const add = vi.fn();
    const configure = watchContent.configureServer as (server: object) => void;
    configure({ watcher: { add } });
    expect(add).toHaveBeenCalledWith(
      fileURLToPath(new URL('../../content/diagrams', import.meta.url)),
    );
    expect(config.plugins).toContain(watchContent);
  });
});
