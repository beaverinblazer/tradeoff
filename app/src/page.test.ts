// The page itself, before the app is on it: app/index.html as it is written.
import { expect, it } from 'vitest';
import html from '../index.html?raw';
import { nameTag } from '../worker/release.ts';

const page = new DOMParser().parseFromString(html, 'text/html');

it('without JavaScript it says so, offers to load again, and does not claim to be loading', () => {
  const said = page.querySelector('body noscript')?.innerHTML ?? '';
  expect(said).toContain('needs JavaScript');
  expect(said).toContain('<a href="/">');
  expect(page.querySelector('head noscript')?.innerHTML).toContain('.waiting { display: none; }');
  expect(page.querySelector('.waiting')?.textContent).toContain('Loading Tradeoff…');
});

it('when the script does not come, a way to load again shows after some seconds, with no script', () => {
  const late = page.querySelector('#app .late');
  expect(late?.querySelector('a')?.getAttribute('href')).toBe('/');
  const css = page.querySelector('head > style')?.textContent;
  expect(css).toMatch(/\.late \{ visibility: hidden; animation: come 0s 8s forwards; \}/);
  expect(css).toMatch(/@keyframes come \{ to \{ visibility: visible; \} \}/);
});

it('the version is “dev” until a build names it', () => {
  expect(html).toContain(nameTag('dev'));
});

it('a shared link has a title and a description, and no picture from another site', () => {
  const og = (name: string) =>
    page.querySelector<HTMLMetaElement>(`meta[property="og:${name}"]`)?.content;
  expect(og('title')).toContain('Tradeoff');
  expect(og('description')).toContain('15 to 20 minutes a day');
  expect(og('image')).toBeUndefined();
  expect(html).not.toMatch(/https?:\/\//);
});
