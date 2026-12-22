// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url));
const Manifest = z.object({
  id: z.string(),
  name: z.string(),
  short_name: z.string(),
  start_url: z.string(),
  display: z.string(),
  background_color: z.string(),
  theme_color: z.string(),
  icons: z.array(
    z.object({
      src: z.string(),
      sizes: z.string(),
      type: z.string(),
      purpose: z.string().optional(),
    }),
  ),
});
const manifest = Manifest.parse(JSON.parse(read('public/manifest.webmanifest').toString()));
const page = read('index.html').toString();

/** A PNG says its width and height at the start. */
function sizeOf(path: string): string {
  const png = read(`public${path}`);
  expect(png.subarray(1, 4).toString()).toBe('PNG');
  return `${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`;
}

describe('installing', () => {
  it('has all that Chrome asks for: a name, a start, a window of its own and both sizes', () => {
    expect(manifest).toMatchObject({ id: '/', name: 'Tradeoff', short_name: 'Tradeoff' });
    expect(manifest).toMatchObject({ start_url: '/', display: 'standalone' });
    const sizes = manifest.icons.filter(({ purpose }) => !purpose).map(({ sizes }) => sizes);
    expect(sizes).toEqual(['192x192', '512x512']);
    expect(manifest.icons.some(({ purpose }) => purpose === 'maskable')).toBe(true);
  });

  it('every icon is there in the size it says', () => {
    for (const { src, sizes } of manifest.icons) expect(sizeOf(src), src).toBe(sizes);
  });

  it('the page names the manifest, the icon and the one of 180 pixels that an iPhone takes', () => {
    expect(page).toContain('<link rel="manifest" href="/manifest.webmanifest">');
    expect(page).toContain('<link rel="icon" href="/icons/icon.svg" type="image/svg+xml">');
    expect(page).toContain('<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">');
    expect(sizeOf('/icons/apple-touch-icon.png')).toBe('180x180');
  });

  it('the window opens in the app’s own background', () => {
    const background = /--bg: (#[0-9a-f]{6})/.exec(read('src/tokens.css').toString())?.[1];
    expect(manifest.background_color).toBe(background);
    expect(manifest.theme_color).toBe(background);
  });
});
