import { afterEach, describe, expect, it, vi } from 'vitest';
import { emptyHistory } from '../schedule/history.ts';
import { fileText } from '../progress/file.ts';
import { type WaitingDefend, changeMemo, putOffToday, readMemo } from './memo.ts';

const KEY = 'tradeoff-sessions';
const asked = { day: '2026-12-22', episode: 'fixture-lunch' };
const defend: WaitingDefend = {
  at: '2026-12-22T09:00:00.000Z',
  topic: 13,
  scenario: 'fixture-fork',
  part: 'review',
  confidence: 'high',
  option: 'B',
};

afterEach(() => {
  vi.restoreAllMocks();
  changeMemo({ chat: undefined, putOff: {}, asked: undefined, defend: undefined });
  localStorage.clear();
});

describe('what this browser remembers', () => {
  it('is empty at first, and each part changes alone', () => {
    expect(readMemo()).toEqual({ putOff: {} });
    changeMemo({ chat: 'claude' });
    changeMemo({ putOff: { 7: '2026-12-22' } });
    changeMemo({ defend });
    expect(readMemo()).toEqual({ chat: 'claude', putOff: { 7: '2026-12-22' }, defend });
    changeMemo({ defend: undefined });
    expect(readMemo()).toEqual({ chat: 'claude', putOff: { 7: '2026-12-22' } });
    changeMemo({ asked });
    expect(readMemo()).toEqual({ chat: 'claude', putOff: { 7: '2026-12-22' }, asked });
  });

  it('a session put off leaves the others put off', () => {
    putOffToday(7, '2026-12-22');
    putOffToday(1, '2026-12-23');
    expect(readMemo().putOff).toEqual({ 7: '2026-12-22', 1: '2026-12-23' });
  });

  it('a part that can’t be read costs only itself', () => {
    const saved = { chat: 'other', putOff: { 7: '2026-12-22' }, defend: { ...defend, option: 7 } };
    localStorage.setItem(KEY, JSON.stringify(saved));
    expect(readMemo()).toEqual({ putOff: { 7: '2026-12-22' } });
    localStorage.setItem(KEY, JSON.stringify({ chat: 'claude', putOff: { 7: 'soon' }, defend }));
    expect(readMemo()).toEqual({ chat: 'claude', putOff: {}, defend });
    const broken = { chat: 'claude', putOff: {}, asked: { ...asked, day: 'soon' }, defend };
    localStorage.setItem(KEY, JSON.stringify(broken));
    expect(readMemo()).toEqual({ chat: 'claude', putOff: {}, defend });
  });

  it('is kept for as long as the tab where the browser refuses to store it', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    changeMemo({ chat: 'chatgpt' });
    expect(readMemo().chat).toBe('chatgpt');
  });

  it('is not in the exported log', () => {
    changeMemo({ chat: 'chatgpt', putOff: { 7: '2026-12-22' }, defend });
    expect(fileText(2, { ...emptyHistory() })).not.toMatch(/chatgpt|putOff|fixture-fork/);
  });
});
