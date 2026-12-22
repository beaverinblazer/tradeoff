import preact from '@preact/preset-vite';
import { defineConfig } from 'vitest/config';
import { watchContent } from './preview/watch.ts';

export default defineConfig({
  plugins: [preact(), watchContent],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}', 'preview/**/*.test.{ts,tsx}'],
    // Far from UTC, so a rule about the local day fails its test when it uses UTC by mistake.
    env: { TZ: 'America/New_York' },
  },
});
