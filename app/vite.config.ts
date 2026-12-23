import preact from '@preact/preset-vite';
import { defineConfig } from 'vitest/config';
import { feedbackStandIn } from './preview/service.ts';
import { watchContent } from './preview/watch.ts';
import { feedbackSetting } from './src/feedback/build.ts';
import { serviceWorker } from './worker/build.ts';

export default defineConfig({
  plugins: [preact(), watchContent, feedbackStandIn, feedbackSetting, serviceWorker],
  // The page has no preload links, so nothing for a first visit to load for older browsers' sake.
  build: { modulePreload: { polyfill: false } },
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
