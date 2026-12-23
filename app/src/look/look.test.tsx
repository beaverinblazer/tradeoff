import { cleanup, render, screen } from '@testing-library/preact';
import { afterEach, describe, expect, it } from 'vitest';
import { PageHead, RunBar } from './Head.tsx';
import { ICONS, Icon } from './Icon.tsx';
import { Meter, Ring, shareOf } from './Meter.tsx';
import { Row, Rows } from './Rows.tsx';

afterEach(cleanup);

describe('an icon', () => {
  it('beside a word is hidden from a screen reader; alone it has a name', () => {
    const { container } = render(<Icon name="save" />);
    expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    render(<Icon name="close" label="Back to Today" />);
    expect(screen.getByRole('img', { name: 'Back to Today' })).toBeTruthy();
  });

  it('is drawn here, each its own', () => {
    const { container } = render(
      <>
        {ICONS.map((name) => (
          <Icon key={name} name={name} />
        ))}
      </>,
    );
    const paths = [...container.querySelectorAll('path')].map((path) => path.getAttribute('d'));
    expect(new Set(paths).size).toBe(ICONS.length);
    expect(container.querySelector('image, use, img')).toBeNull();
  });
});

describe('a row', () => {
  it('that leads somewhere is named by its title, and the rest is read after it', () => {
    render(
      <Rows>
        <Row icon="save" title="Keep a copy" about="On this device" end="Later" href="#/backup" />
      </Rows>,
    );
    const link = screen.getByRole('link', { name: 'Keep a copy' });
    const said = (link.getAttribute('aria-describedby') ?? '')
      .split(' ')
      .map((id) => document.getElementById(id)?.textContent);
    expect(said).toEqual(['On this device', 'Later']);
  });
});

describe('a bar', () => {
  it('and the ring are pictures of a number that stands beside them, so they are not read out', () => {
    const { container } = render(
      <>
        <Meter percent={40} />
        <Ring percent={40}>
          <strong>4</strong> of 10
        </Ring>
      </>,
    );
    expect(container.querySelector('.track')?.getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelector('.ring svg')?.getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelector('.ring p')?.textContent).toBe('4 of 10');
  });

  it('is empty where there is nothing to count', () => {
    expect([shareOf(0, 0), shareOf(1, 4), shareOf(4, 4)]).toEqual([0, 25, 100]);
  });
});

describe('the head of a screen', () => {
  it('under another one leads back to it by name', () => {
    render(<PageHead title="Privacy" back={{ href: '#/help', name: 'Help' }} />);
    const back = screen.getByRole('link', { name: 'Back to Help' });
    expect(back.getAttribute('href')).toBe('#/help');
  });

  it('where something runs has the way out, how far it is and the time left', () => {
    render(
      <RunBar so={{ label: 'Today so far', done: 30, all: 120, left: 'about 2 minutes left' }} />,
    );
    expect(screen.getByRole('link', { name: 'Back to Today' }).getAttribute('href')).toBe(
      '#/today',
    );
    const bar = screen.getByRole<HTMLProgressElement>('progressbar', { name: 'Today so far' });
    expect([bar.value, bar.max]).toEqual([30, 120]);
    expect(screen.getByText('about 2 minutes left')).toBeTruthy();
  });
});
