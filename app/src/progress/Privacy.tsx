// What is saved, where, and what leaves the browser. Whoever makes the app save or send something
// else says so here.
import { useContext } from 'preact/hooks';
import { CoffeeAt } from '../feedback/Coffee.tsx';
import { FeedbackTo } from '../feedback/Feedback.tsx';
import { PageHead } from '../look/Head.tsx';

export function Privacy() {
  const takesFeedback = useContext(FeedbackTo) !== undefined;
  const hasCoffee = useContext(CoffeeAt) !== '';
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
          failed. The app asks for its files and for a new version when you open it, and looks again
          now and then.
        </p>
        <p>
          An AI session runs in your own chat app, Claude or ChatGPT, under its terms. The app opens
          it with a text that you can read first, and only when you press the button. For a card you
          take there, the text has your answer in it. A link to a source opens somebody else’s
          website{hasCoffee && ', and so does the coffee link'}.
        </p>
      </section>
      {takesFeedback && (
        <section class="panel">
          <h2>When you write to us</h2>
          <p>
            “Give feedback” and “Report a problem” send nothing until you press Send. Then we get
            your words, your files, whether it is a problem, an idea or a question, what it is
            about, and the app’s version: nothing about you, your answers or your progress. There is
            no name or address with it, so we can’t write back.
          </p>
          <p>
            It goes to BugDrop, a service that makes a page of it in our public project at GitHub.
            Anybody can read your words there, open your files and copy them. We can delete them,
            but they may stay in GitHub’s history.
          </p>
          <p>
            BugDrop sees your internet address and your kind of browser, as any website does, and
            says that it keeps the address for about 15 minutes, against floods of messages, and
            your message not at all.
          </p>
          <p>
            Place and camera data are taken out of a picture before it is sent. A video or a PDF
            goes as it is. Please send no personal data.
          </p>
        </section>
      )}
    </div>
  );
}
