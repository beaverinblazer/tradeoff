import preact from '@preact/preset-vite';
import { defineConfig } from 'vitest/config';
import { watchContent } from './preview/watch.ts';
import { reportAddress } from './src/report/build.ts';
import { serviceWorker } from './worker/build.ts';

export default defineConfig({
  plugins: [preact(), watchContent, reportAddress, serviceWorker],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}', 'preview/**/*.test.{ts,tsx}', 'worker/**/*.test.ts'],
    setupFiles: ['src/test-setup.ts'],
    // Far from UTC, so a rule about the local day fails its test when it uses UTC by mistake.
    env: { TZ: 'America/New_York' },
    // Several checks may run on one machine: a slow minute is no failure.
    testTimeout: 30_000,
  },
});
