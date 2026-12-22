import { describe, expect, it, vi } from 'vitest';
import { shop } from '../src/diagram/fixture.ts';
import { writtenIn } from './written.ts';

vi.mock('./files.ts', () => ({
  files: {
    '../../content/diagrams/b-broken.json': '{',
    '../../content/diagrams/a-shop.json': JSON.stringify({ ...shop, title: 'Written by hand' }),
  },
}));

describe('the preview of diagrams', () => {
  it('shows the diagrams in content/diagrams/, each under its file, step by step', async () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = vi.fn();
        disconnect = vi.fn();
      },
    );
    document.body.innerHTML = '<div id="app"></div>';
    await import('./diagram.tsx');
    const [first, second] = document.querySelectorAll('article');
    expect(first?.querySelector('h2')?.textContent).toBe('a-shop.json');
    expect(first?.querySelector('figcaption')?.textContent).toBe('Written by hand');
    expect(first?.textContent).toContain('Step 12');
    expect(second?.textContent).toContain('is not valid JSON');
  });

  it('takes them from the folder the content check reads', async () => {
    const { default: source } = await import('./files.ts?raw');
    expect(source).toContain("'../../content/diagrams/*.json'");
  });

  it('says why a diagram can’t be drawn', () => {
    const [bad] = writtenIn({ 'x/bad.json': JSON.stringify({ ...shop, boxes: [] }) });
    expect(bad?.file).toBe('bad.json');
    expect(bad && 'problem' in bad ? bad.problem : '').toContain('boxes');
  });
});
