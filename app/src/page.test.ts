// The page itself, before the app is on it: app/index.html as it is written.
import { expect, it } from 'vitest';
import html from '../index.html?raw';
import { nameTag } from '../worker/release.ts';
import { HOME } from './home.ts';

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

it('the served text shows only where scripts are off, so nobody sees or hears it beside the app', () => {
  const about = page.querySelectorAll('#app > .about');
  expect(about).toHaveLength(1);
  expect(page.querySelector('head > style')?.textContent).toContain('.about { display: none; }');
  expect(page.querySelector('head noscript')?.innerHTML).toContain('.about { display: block; }');
});

it('every whole address in the page is the home address, which the app names too', () => {
  const others = [...html.matchAll(/https?:\/\/[^"\s]+/g)]
    .map(([address]) => address)
    .filter((address) => !address.startsWith(`${HOME}/`) && address !== 'https://schema.org');
  expect(others).toEqual([]);
  expect(page.querySelector('link[rel=canonical]')?.getAttribute('href')).toBe(`${HOME}/`);
});
