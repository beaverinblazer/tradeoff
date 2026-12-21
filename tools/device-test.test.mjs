// The device test page's rules, run against the pure functions in its "logic" script.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const html = readFileSync(new URL('../app/public/device-test/index.html', import.meta.url), 'utf8');
const source = /<script id="logic">([\s\S]*?)<\/script>/.exec(html)[1];
// The browser's objects are stand-ins, filled in by the tests that run a tap.
const browser = { document: {}, navigator: {} };
const page = new Function(
  'document',
  'navigator',
  `${source}; return { copy, SAMPLE_CODE, SHORT_PROMPT, END_WORD, LONG_LENGTH, APPS, checksFor, copyBeforeOpening, longPrompt, checkResultCode, readStored, buildSummary };`,
)(browser.document, browser.navigator);
const { checkResultCode } = page;

test('a valid code passes', () => {
  for (const code of [page.SAMPLE_CODE, 'TR1-S00-0.0.0.0-W0-K1', ' `TR1-S07-4.3.2.4-W12.19-K4`\n']) {
    assert.equal(checkResultCode(code).ok, true, code);
  }
});

test('a wrong check digit fails and says which digit was expected', () => {
  const result = checkResultCode('TR1-S07-4.3.2.4-W12.19-K9');
  assert.equal(result.ok, false);
  assert.match(result.reason, /wrong check digit: the code says 9, its digits give 4/);
});

test('any one changed digit fails', () => {
  const code = page.SAMPLE_CODE;
  for (let i = code.indexOf('S'); i < code.length; i += 1) {
    if (!/\d/.test(code[i])) continue;
    const changed = code.slice(0, i) + ((Number(code[i]) + 1) % 10) + code.slice(i + 1);
    assert.equal(checkResultCode(changed).ok, false, changed);
  }
});

test('a wrong shape fails with the reason shown', () => {
  const cases = [
    ['', /nothing pasted/],
    ['TR1-S07-4.3.2.4-K4', /5 parts/],
    ['TR2-S07-4.3.2.4-W12.19-K4', /start with TR1/],
    ['TR1-S7-4.3.2.4-W12.19-K4', /session/],
    ['TR1-S07-4.3.2.5-W12.19-K4', /scores/],
    ['TR1-S07-4.3.2-W12.19-K4', /scores/],
    ['TR1-S07-4.3.2.4-W-K4', /weak/],
    ['TR1-S07-4.3.2.4-W012-K4', /weak/],
    ['TR1-S07-4.3.2.4-W12.19-44', /end with K/],
    ['Here is your code: TR1-S07-4.3.2.4-W12.19-K4', /start with TR1/],
  ];
  for (const [code, reason] of cases) {
    const result = checkResultCode(code);
    assert.equal(result.ok, false, code);
    assert.match(result.reason, reason, code);
  }
});

test('the short prompt is about 300 characters and asks for the sample code in a code block', () => {
  assert.ok(page.SHORT_PROMPT.length >= 250 && page.SHORT_PROMPT.length <= 350, `${page.SHORT_PROMPT.length}`);
  assert.ok(page.SHORT_PROMPT.includes(page.SAMPLE_CODE));
  assert.match(page.SHORT_PROMPT, /code block/);
});

test('the long prompt is the planned 6000 characters and ends with the end word', () => {
  const { text, sections } = page.longPrompt();
  assert.equal(text.length, page.LONG_LENGTH);
  assert.ok(text.endsWith(page.END_WORD));
  assert.equal(text.match(/\nSection \d+\./g).length, sections);
});

test('Claude and ChatGPT links carry the whole prompt; Gemini opens a plain chat', () => {
  const prompt = 'a & b\n#c';
  for (const app of page.APPS) {
    for (const link of app.links) {
      const url = new URL(link.url(prompt));
      assert.equal(url.searchParams.get('q'), app.id === 'gemini' ? null : prompt, url.href);
    }
  }
});

test('stored results keep only known entries', () => {
  assert.deepEqual(page.readStored('not json'), {});
  assert.deepEqual(page.readStored(null), {});
  const stored = JSON.stringify({ 'claude.phone.web-long': { outcome: 'great', note: 7 }, junk: { outcome: 'works' } });
  assert.deepEqual(page.readStored(stored), { 'claude.phone.web-long': { outcome: '', note: '' } });
});

test('the summary lists every check of a tried device, with notes on one line', () => {
  const summary = page.buildSummary({ 'gemini.phone.paste-short': { outcome: 'partly', note: 'had to\npaste' } });
  assert.match(summary, /Gemini, phone\n- copy and paste, short prompt: partly \(had to paste\)/);
  assert.match(summary, /Claude, phone\n- web, short prompt: not tried/);
  assert.doesNotMatch(summary, /laptop/);
  assert.match(page.buildSummary({}), /Nothing filled in yet/);
});

test('every way in has its own row per prompt length, the share sheet on phones only', () => {
  const claude = page.APPS[0];
  const ids = (device) => page.checksFor(claude, device).map((check) => check.id);
  assert.deepEqual(ids('laptop'), ['web-short', 'web-long', 'app-short', 'app-long', 'paste', 'back']);
  assert.deepEqual(ids('phone'), ['web-short', 'web-long', 'app-short', 'app-long', 'share-short', 'share-long', 'paste', 'back']);
  const gemini = page.APPS.find((app) => app.id === 'gemini');
  assert.deepEqual(page.checksFor(gemini, 'laptop').map((check) => check.id), ['paste-short', 'paste-long', 'back']);
});

test('works, partly and fails mean the same on the page and in the proofs README', () => {
  const readme = readFileSync(new URL('../docs/proofs/README.md', import.meta.url), 'utf8');
  const plain = (text) => text.replace(/<[^>]+>|\*/g, '').replace(/\s+/g, ' ');
  for (const meaning of [
    'works: the prompt arrived in the box',
    'partly: needed a paste or an extra step',
    'fails: never got there',
  ]) {
    assert.ok(plain(html).includes(meaning), `page: ${meaning}`);
    assert.ok(plain(readme).includes(meaning), `README: ${meaning}`);
  }
});

// Runs one tap and records what happened, in order.
function tap(copiesNow, copiesLater) {
  const log = [];
  const done = page.copyBeforeOpening({ preventDefault: () => log.push('hold the chat') }, 'p', {
    copyNow: () => (log.push('copy'), copiesNow),
    copyLater: async () => {
      if (!copiesLater) throw new Error('refused');
      log.push('copy later');
    },
    copied: () => log.push('confirm'),
    copiedLate: () => log.push('confirm and offer the chat'),
    failed: () => log.push('show the text'),
  });
  // What has happened by the time the tap returns is what precedes the chat opening.
  return { log, atReturn: [...log], done };
}

test('the copy happens and is confirmed inside the tap, before the chat opens', () => {
  assert.deepEqual(tap(true).atReturn, ['copy', 'confirm']);
});

test('a chat is held back until a late copy is done', async () => {
  const late = tap(false, true);
  assert.deepEqual(late.atReturn.slice(0, 2), ['copy', 'hold the chat']);
  await late.done;
  assert.deepEqual(late.log, ['copy', 'hold the chat', 'copy later', 'confirm and offer the chat']);
  const refused = tap(false, false);
  await refused.done;
  assert.deepEqual(refused.log, ['copy', 'hold the chat', 'show the text']);
});

test('a tap on a chat button has copied the whole prompt by the time it returns', () => {
  const log = [];
  let box = null;
  Object.assign(browser.document, {
    activeElement: null,
    body: { append: (node) => (box = node) },
    createElement: () => ({
      value: '',
      selected: '',
      append() {},
      setAttribute() {},
      focus() {},
      remove: () => (box = null),
      setSelectionRange(from, to) {
        this.selected = this.value.slice(from, to);
      },
    }),
    execCommand: (command) => (log.push(`${command}: ${box.selected}`), true),
  });
  const status = { replaceChildren: (text) => log.push(text) };
  page.copy({ currentTarget: {}, preventDefault: () => log.push('held') }, 'the prompt', status, 'it');
  assert.deepEqual(log, ['copy: the prompt', 'Copied it (10 characters).']);
  assert.equal(box, null);
});

test('every chat button calls the copy directly from its tap', () => {
  assert.match(html, /addEventListener\('click', \(event\) => copy\(event, prompt\.text/);
});
