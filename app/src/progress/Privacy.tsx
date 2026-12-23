// What is saved, where, and what leaves the browser. Whoever makes the app save or send something
// else says so here.
import { useContext } from 'preact/hooks';
import { PageHead } from '../look/Head.tsx';
import { ReportTo } from '../report/ReportProblem.tsx';

export function Privacy() {
  const takesReports = useContext(ReportTo) !== '';
  return (
    <div class="backup">
      <PageHead title="Privacy" back={{ href: '#/help', name: 'Help' }} />
      <p>
        Tradeoff has no accounts, no cookies and no statistics. What you do here is not sent to us
        or to anybody else.
      </p>
      <section class="panel">
        <h2>What is saved, and where</h2>
        <p>
          Only in this browser, on this device: your answers, how sure you were, the episodes, tests
          and AI sessions you did with their scores, and when. Beside that it keeps a few small
          things, such as where you are in an episode and which chat app you use, and a copy of the
          course, so that it works offline.
        </p>
        <p>
          It is gone when you clear this browser’s data for the site. The browser may also clear it
          by itself: Safari may do so after a week without a visit.{' '}
          <a class="in-text" href="#/backup">
            Back up
          </a>{' '}
          has the export, which is a file on your device.
        </p>
      </section>
      <section class="panel">
        <h2>What others see</h2>
        <p>
          Cloudflare, which hosts this site, sees ordinary web requests, as on any website: your
          internet address, your kind of browser, which files it asks for, and that a request has
          failed. The app asks for its files when you open it, and looks for a new version now and
          then.
        </p>
        <p>
          An AI session runs in your own chat app, Claude or ChatGPT, under its terms. The app opens
          it with a text that you can read first, and only when you press the button. For a card you
          take there, the text has your answer in it. A link to a source opens somebody else’s
          website.
        </p>
        {takesReports && (
          <p>
            “Report a problem” opens an email in your own mail program. Nothing goes out unless you
            send it. Whoever reads it sees your mail address, but nothing about your answers or your
            progress.
          </p>
        )}
      </section>
    </div>
  );
}
