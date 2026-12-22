// @vitest-environment node
import { describe, expect, it } from 'vitest';
import config from '../../vite.config.ts';
import { reportAddress, whereReportsGo } from './build.ts';
import { type Reported, letterOn, mailLink } from './report.ts';

const TO = 'reports@example.com';
const card: Reported = { kind: 'card', id: 'fixture-fork' };

/** What a mail program makes of a link. */
function read(link: string) {
  const [, to = '', query = ''] = /^mailto:([^?]*)\?(.*)$/.exec(link) ?? [];
  const fields = query.split('&').map((field) => field.split('='));
  const field = (name: string) =>
    decodeURIComponent(fields.find(([one]) => one === name)?.[1] ?? '');
  return { to: decodeURIComponent(to), subject: field('subject'), body: field('body') };
}

describe('the email', () => {
  it('names the item, the kind of screen and the version, has an empty line to write on, and holds nothing more', () => {
    expect(letterOn(card, 'abc123')).toEqual({
      subject: 'Tradeoff: card fixture-fork',
      text: 'What is wrong or unclear?\n\n\nAbout: card fixture-fork\nVersion: abc123',
    });
  });

  it('says where in the item, and its title, when it has them', () => {
    const step = { kind: 'episode', id: 'rush', at: 'decision 6, step 2', title: 'Rush' } as const;
    expect(letterOn(step, 'dev').text).toContain('About: episode rush, decision 6, step 2, “Rush”');
  });

  it('is about the app when it is about no item', () => {
    const { subject, text } = letterOn(undefined, 'dev');
    expect(subject).toBe('Tradeoff: the app');
    expect(text).toContain('About: the app\n');
  });

  it('umlauts, quotes, signs and line breaks arrive as they were written', () => {
    const title = 'Käse & “Brot” = 100% + "Öl"? #1 🧀';
    const letter = letterOn({ kind: 'note', id: 'kaese', title }, 'dev');
    const link = mailLink(TO, letter);
    // Only what every mail program takes: a plus would stay a plus, and a bare quote ends the link.
    expect(link).toMatch(
      /^mailto:reports@example\.com\?subject=[\w%.!~*'()-]+&body=[\w%.!~*'()-]+$/,
    );
    expect(link).toContain('%0D%0A');
    expect(link).not.toMatch(/(?<!%0D)%0A/);
    const mail = read(link);
    expect(mail).toEqual({
      to: TO,
      subject: letter.subject,
      body: letter.text.replaceAll('\n', '\r\n'),
    });
    expect(mail.body).toContain(title);
  });

  it('a plus in the address stays one', () => {
    // Some programs read a bare one as a space.
    expect(mailLink('a+b@example.com', letterOn(card, 'dev'))).toMatch(
      /^mailto:a%2Bb@example\.com\?/,
    );
  });

  it('is short enough for common mail programs, however long a title is', () => {
    const long = { kind: 'decision', id: 13, title: '🧀'.repeat(5000) } as const;
    expect(mailLink(TO, letterOn(long, 'a'.repeat(16))).length).toBeLessThan(2000);
  });
});

describe('the build', () => {
  it('looks at the address each time, so that a mistyped one stops it', () => {
    expect(config.plugins).toContain(reportAddress);
  });

  it('says in one line that there is no address, and where to set one', () => {
    expect(whereReportsGo('')).toMatch(
      /^reports: no address in app\/src\/report\/address\.ts, .+$/,
    );
  });

  it('says where reports go', () => {
    expect(whereReportsGo(TO)).toBe('reports: they go to reports@example.com');
  });

  it('stops at an address that no mail could reach', () => {
    for (const wrong of [
      ' ',
      'reports',
      'reports@example',
      ' a@example.com',
      'mailto:a@example.com',
    ]) {
      expect(() => whereReportsGo(wrong), wrong).toThrow('is not an email address');
    }
  });
});
