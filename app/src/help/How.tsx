// How Tradeoff works, on one short page: what Today does not explain.
import type { ComponentChildren } from 'preact';
import { FORGIVEN } from '../growth/days.ts';
import { PageHead } from '../look/Head.tsx';
import type { IconName } from '../look/Icon.tsx';
import { Tile } from '../look/Rows.tsx';
import './help.css';

interface PartProps {
  icon: IconName;
  title: string;
  children: ComponentChildren;
}

const Part = ({ icon, title, children }: PartProps) => (
  <section class="panel">
    <Tile icon={icon} />
    <div>
      <h2>{title}</h2>
      <p>{children}</p>
    </div>
  </section>
);

/** `episodes`: how many the course has. */
export const How = ({ episodes }: { episodes: number }) => (
  <div class="how">
    <PageHead title="How Tradeoff works" back={{ href: '#/help', name: 'Help' }} />
    <p>
      Here you learn to judge system designs: when to choose one over another, and what that choice
      costs. The course follows a growing company, in {episodes} short episodes.
    </p>
    <Part icon="time" title="A day">
      A day takes 15 to 20 minutes, and the first ones are shorter. If you learn on most days, the
      whole course takes about eight to ten months, or a year if many answers go wrong.
    </Part>
    <Part icon="book" title="Episodes">
      An episode tells what happens at the company, and asks what you would do. Once the last
      episode about a decision is done, its page opens under Decisions, to look things up in.
    </Part>
    <Part icon="review" title="Reviews">
      A decision comes back as cards with other cases: first after a day, then after longer and
      longer times. You also say how sure you are. After a wrong answer it comes back sooner.
    </Part>
    <Part icon="chat" title="AI sessions">
      About once a week a session in your own chat app, Claude or ChatGPT, takes the episode’s
      place. You can always put it off, and the course goes on.
    </Part>
    <Part icon="flag" title="Two tests">
      You can take the first test before you start, or in your first week. The final test, before
      the last unit, asks the same questions, so you can see how far you have come.
    </Part>
    <Part icon="check" title="Breaks">
      A break is fine: it makes no day longer, and Today goes on from where you are. Your days in a
      row go on through a break of up to {FORGIVEN} days.
    </Part>
    <Part icon="save" title="Your progress">
      What you do is saved on this device only, with no account. A new version of the app opens by
      itself, and your progress stays. Coming from another device?{' '}
      <a class="in-text" href="#/backup">
        Import your progress
      </a>
      .
    </Part>
  </div>
);
