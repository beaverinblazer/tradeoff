// Help: how the app works, the back-up, privacy and feedback, each a page of its own, the coffee link and
// the version.
import { Coffee } from '../feedback/Coffee.tsx';
import { TellUs } from '../feedback/Feedback.tsx';
import { PageHead } from '../look/Head.tsx';
import { versionName } from '../offline/updates.ts';
import { Row, Rows } from '../look/Rows.tsx';
import './help.css';

export const Help = () => (
  <div class="help">
    <PageHead title="Help" />
    <Rows>
      <Row
        icon="help"
        title="How Tradeoff works"
        about="Episodes, reviews and tests"
        href="#/how"
      />
      <Row
        icon="save"
        title="Back up and move"
        about="To another phone or computer"
        href="#/backup"
      />
      <Row icon="lock" title="Privacy" about="What is saved, and where" href="#/privacy" />
    </Rows>
    <TellUs />
    <Coffee />
    <p class="version">Version {versionName()}</p>
  </div>
);
